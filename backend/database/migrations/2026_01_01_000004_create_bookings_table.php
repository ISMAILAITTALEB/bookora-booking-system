<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void { Schema::create('bookings', function (Blueprint $t) {
        $t->id();
        $t->foreignId('user_id')->constrained()->cascadeOnDelete();
        $t->foreignId('room_id')->constrained()->cascadeOnDelete();
        $t->date('check_in'); $t->date('check_out');
        $t->unsignedTinyInteger('guests')->default(1);
        $t->decimal('total_price', 10, 2);
        $t->enum('status', ['pending','confirmed','cancelled','completed'])->default('pending');
        $t->string('guest_name'); $t->string('guest_email'); $t->string('guest_phone')->nullable();
        $t->text('notes')->nullable();
        $t->timestamps();
    }); }
    public function down(): void { Schema::dropIfExists('bookings'); }
};
