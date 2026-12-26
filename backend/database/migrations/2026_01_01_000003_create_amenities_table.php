<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('amenities', function (Blueprint $t) {
            $t->id(); $t->string('name')->unique(); $t->string('icon')->nullable(); $t->timestamps();
        });
        Schema::create('room_amenities', function (Blueprint $t) {
            $t->foreignId('room_id')->constrained()->cascadeOnDelete();
            $t->foreignId('amenity_id')->constrained()->cascadeOnDelete();
            $t->primary(['room_id','amenity_id']);
        });
    }
    public function down(): void { Schema::dropIfExists('room_amenities'); Schema::dropIfExists('amenities'); }
};
