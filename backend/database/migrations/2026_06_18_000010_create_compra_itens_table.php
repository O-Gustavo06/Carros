<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('compra_itens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('compra_id')->constrained('compras')->cascadeOnDelete();
            $table->unsignedBigInteger('estoque_id')->nullable();
            $table->foreign('estoque_id')->references('id')->on('estoque')->nullOnDelete();
            $table->string('descricao');
            $table->decimal('quantidade', 10, 2)->default(1);
            $table->decimal('valor_unitario', 14, 2)->default(0);
            $table->decimal('valor_total', 14, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('compra_itens');
    }
};
