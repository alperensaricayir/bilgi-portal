<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContentAccess extends Model
{
    protected $table = 'content_access';
    protected $fillable = ['content_id', 'user_id'];

    public function content()
    {
        return $this->belongsTo(Content::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
