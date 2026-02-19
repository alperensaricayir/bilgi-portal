<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class ChunkUploadController extends Controller
{
    public function upload(Request $request)
    {
        // Increase limits for this request
        set_time_limit(0);
        ini_set('memory_limit', '512M');

        try {
            Log::info('Chunk upload request received', [
                'has_chunk' => $request->hasFile('chunk'),
                'chunk_size' => $request->hasFile('chunk') ? $request->file('chunk')->getSize() : 0,
                'chunk_index' => $request->input('chunkIndex'),
                'total_chunks' => $request->input('totalChunks'),
                'upload_id' => $request->input('uploadId'),
            ]);

            $request->validate([
                'chunk' => 'required|file',
                'chunkIndex' => 'required|integer',
                'totalChunks' => 'required|integer',
                'uploadId' => 'required|string',
                'fileName' => 'required|string',
                'fileSize' => 'required|integer',
            ]);

            $chunkIndex = (int) $request->input('chunkIndex');
            $totalChunks = (int) $request->input('totalChunks');
            $uploadId = $request->input('uploadId');
            $fileName = $request->input('fileName');
            $fileSize = (int) $request->input('fileSize');

            // Create temp directory for this upload
            $tempDir = storage_path('app/temp-uploads/' . $uploadId);
            if (!file_exists($tempDir)) {
                if (!mkdir($tempDir, 0755, true)) {
                    Log::error("Failed to create temp directory: {$tempDir}");
                    return response()->json([
                        'success' => false,
                        'message' => 'Failed to create temporary upload directory'
                    ], 500);
                }
            }

            // Save the chunk
            $chunkPath = $tempDir . '/chunk_' . $chunkIndex;
            try {
                $request->file('chunk')->move($tempDir, 'chunk_' . $chunkIndex);
                Log::info("Chunk saved successfully: {$chunkPath}");
            } catch (\Exception $e) {
                Log::error("Failed to save chunk: " . $e->getMessage());
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to save chunk: ' . $e->getMessage()
                ], 500);
            }

            Log::info("Received chunk {$chunkIndex}/{$totalChunks} for upload {$uploadId}");

            // Check if this is the last chunk
            if ($chunkIndex === $totalChunks - 1) {
                return $this->assembleChunks($request, $uploadId, $fileName, $totalChunks);
            }

            return response()->json([
                'success' => true,
                'chunkIndex' => $chunkIndex,
                'message' => 'Chunk uploaded successfully'
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::error('Validation error in chunk upload:', [
                'errors' => $e->errors(),
                'message' => $e->getMessage(),
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Unexpected error in chunk upload:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Upload failed: ' . $e->getMessage()
            ], 500);
        }
    }

    protected function assembleChunks(Request $request, string $uploadId, string $fileName, int $totalChunks)
    {
        $tempDir = storage_path('app/temp-uploads/' . $uploadId);
        
        // Determine file type and destination
        $extension = pathinfo($fileName, PATHINFO_EXTENSION);
        $isVideo = in_array(strtolower($extension), ['mp4', 'avi', 'mov', 'mkv', 'webm', 'flv', 'wmv']);
        $folder = $isVideo ? 'videos' : 'documents';
        
        // Generate unique filename
        $uniqueFileName = uniqid() . '_' . time() . '.' . $extension;
        $destinationPath = storage_path('app/public/' . $folder . '/' . $uniqueFileName);
        
        // Ensure destination directory exists
        $destinationDir = dirname($destinationPath);
        if (!file_exists($destinationDir)) {
            mkdir($destinationDir, 0755, true);
        }

        // Combine all chunks
        $finalFile = fopen($destinationPath, 'wb');
        
        for ($i = 0; $i < $totalChunks; $i++) {
            $chunkPath = $tempDir . '/chunk_' . $i;
            
            if (!file_exists($chunkPath)) {
                fclose($finalFile);
                $this->cleanupTempDir($tempDir);
                return response()->json([
                    'success' => false,
                    'message' => "Missing chunk {$i}"
                ], 400);
            }
            
            $chunk = fopen($chunkPath, 'rb');
            stream_copy_to_stream($chunk, $finalFile);
            fclose($chunk);
        }
        
        fclose($finalFile);
        
        Log::info("Successfully assembled file for upload {$uploadId}");

        // Clean up temp directory
        $this->cleanupTempDir($tempDir);

        // Store the file path relative to storage/app/public
        $relativePath = $folder . '/' . $uniqueFileName;

        // Return the path to be used by the content controller
        return response()->json([
            'success' => true,
            'path' => $relativePath,
            'uploadId' => $uploadId,
            'message' => 'Upload completed successfully'
        ]);
    }

    protected function cleanupTempDir(string $tempDir)
    {
        if (file_exists($tempDir)) {
            $files = glob($tempDir . '/*');
            foreach ($files as $file) {
                if (is_file($file)) {
                    unlink($file);
                }
            }
            rmdir($tempDir);
        }
    }
}
