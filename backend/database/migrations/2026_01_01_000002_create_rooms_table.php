<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void { Schema::create('rooms', function (Blueprint $t) {
        $t->id(); $t->string('name'); $t->string('slug')->unique();
        $t->enum('type', ['single','double','suite','family']);
        $t->text('description')->nullable();
        $t->decimal('price_per_night', 10, 2);
        $t->unsignedTinyInteger('capacity')->default(2);
        $t->unsignedSmallInteger('size_sqm')->nullable();
        $t->string('beds')->nullable();
        $t->string('image_url')->nullable();
        $t->boolean('is_active')->default(true);
        $t->timestamps();
    }); }
    public function down(): void { Schema::dropIfExists('rooms'); }
};
