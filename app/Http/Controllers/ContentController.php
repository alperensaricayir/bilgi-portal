<?php

namespace App\Http\Controllers;

use App\Models\Content;
use App\Models\Category;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Process;

class ContentController extends Controller
{
    public function index()
    {
        $user = auth()->user();
        $contents = Content::with('user', 'category')
            ->where(function ($query) use ($user) {
                $query->where('visibility', 'public')
                    ->orWhere('user_id', $user->id)
                    ->orWhereHas('sharedUsers', function ($q) use ($user) {
                        $q->where('users.id', $user->id);
                    });
            })
            ->latest()
            ->paginate(12);

        return Inertia::render('Contents/Index', [
            'contents' => $contents
        ]);
    }

    public function create()
    {
        return Inertia::render('Contents/Create', [
            'categories' => Category::all(), // Flattened for now, or handle hierarchy in frontend
            'users' => User::where('id', '!=', auth()->id())->get()
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'type' => 'required|in:video,document',
            'file' => 'nullable|file|max:10485760', // 10GB max
            'file_path' => 'nullable|string', // For chunked uploads
            'visibility' => 'required|in:public,private,shared',
            'shared_users' => 'nullable|array',
            'shared_users.*' => 'exists:users,id',
            'cover_image' => 'nullable|image|max:2048'
        ]);

        // Check if this is a chunked upload (file_path provided) or regular upload
        if ($request->has('file_path') && $request->file_path) {
            // Chunked upload - file already uploaded
            $path = $request->file_path;
        } else if ($request->hasFile('file')) {
            // Regular upload
            $path = $request->file('file')->store($request->type . 's', 'public');
        } else {
            return back()->withErrors(['file' => 'No file provided']);
        }
        
        $coverImagePath = null;

        if ($request->hasFile('cover_image')) {
            $coverImagePath = $request->file('cover_image')->store('covers', 'public');
        } elseif ($request->type === 'video') {
            // Attempt to generate thumbnail with ffmpeg
            $thumbnailName = 'covers/' . pathinfo($path, PATHINFO_FILENAME) . '.jpg';
            $fullVideoPath = storage_path('app/public/' . $path);
            $fullThumbnailPath = storage_path('app/public/' . $thumbnailName);

            // Ensure directory exists
            Storage::disk('public')->makeDirectory('covers');

            // Simple ffmpeg command: extract frame at 1 second
            // Requires ffmpeg to be in PATH
            $ffmpegPath = 'C:\Users\Guney\AppData\Local\Microsoft\WinGet\Links\ffmpeg.exe';
            if (!file_exists($ffmpegPath)) {
                // Fallback to searching in default WinGet package location if link is missing
                $ffmpegPath = glob('C:\Users\Guney\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_*\*\bin\ffmpeg.exe')[0] ?? 'ffmpeg';
            }

            $command = "\"{$ffmpegPath}\" -i \"{$fullVideoPath}\" -ss 00:00:01 -vframes 1 \"{$fullThumbnailPath}\"";
            \Illuminate\Support\Facades\Log::info("Running FFmpeg command: " . $command);

            $result = Process::run($command);

            if ($result->successful()) {
                \Illuminate\Support\Facades\Log::info("FFmpeg success.");
                $coverImagePath = $thumbnailName;
            } else {
                \Illuminate\Support\Facades\Log::error("FFmpeg failed: " . $result->errorOutput());
                \Illuminate\Support\Facades\Log::error("FFmpeg output: " . $result->output());
            }
        }

        $content = Content::create([
            'user_id' => auth()->id(),
            'category_id' => $request->category_id,
            'title' => $request->title,
            'description' => $request->description,
            'type' => $request->type,
            'file_path' => $path,
            'cover_image_path' => $coverImagePath,
            'visibility' => $request->visibility,
        ]);

        if ($request->visibility === 'shared' && $request->shared_users) {
            $content->sharedUsers()->sync($request->shared_users);
        }

        return redirect()->route('contents.index')->with('success', 'Content uploaded successfully.');
    }

    public function show(Content $content)
    {
        $user = auth()->user();

        // Authorization check
        if ($content->visibility === 'private' && $content->user_id !== $user->id) {
            abort(403);
        }
        if ($content->visibility === 'shared') {
            if ($content->user_id !== $user->id && !$content->sharedUsers->contains($user->id)) {
                abort(403);
            }
        }

        return Inertia::render('Contents/Show', [
            'content' => $content->load('user', 'category'),
            'canEdit' => $content->user_id === $user->id
        ]);
    }

    public function destroy(Content $content)
    {
        if ($content->user_id !== auth()->id()) {
            abort(403);
        }

        Storage::disk('public')->delete($content->file_path);
        if ($content->cover_image_path) {
            Storage::disk('public')->delete($content->cover_image_path);
        }

        $content->delete();

        return redirect()->route('contents.index')->with('success', 'Content deleted successfully.');
    }
}
