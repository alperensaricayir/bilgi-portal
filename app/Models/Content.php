<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Content extends Model
{
    protected $fillable = ['user_id', 'category_id', 'title', 'description', 'type', 'file_path', 'cover_image_path', 'visibility'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function contentAccess()
    {
        return $this->hasMany(ContentAccess::class);
    }

    public function sharedUsers()
    {
        return $this->belongsToMany(User::class, 'content_access', 'content_id', 'user_id');
    }
}
