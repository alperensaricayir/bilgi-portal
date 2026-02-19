<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }

    return redirect()->route('login');
})->name('home');

$appMiddleware = ['auth'];

if (! app()->isLocal()) {
    $appMiddleware[] = 'verified';
}

Route::middleware($appMiddleware)->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    Route::resource('categories', \App\Http\Controllers\CategoryController::class);
    Route::resource('contents', \App\Http\Controllers\ContentController::class);
    
    // Chunk upload route for large files
    Route::post('upload-chunk', [\App\Http\Controllers\ChunkUploadController::class, 'upload'])->name('upload.chunk');
});

require __DIR__ . '/settings.php';
