<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('estoque_movimentacoes', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('estoque_id');
            $table->foreign('estoque_id')->references('id')->on('estoque')->cascadeOnDelete();
            $table->enum('tipo', ['entrada', 'saida', 'ajuste'])->default('entrada');
            $table->integer('quantidade');        // positivo = entrada, negativo = saída
            $table->integer('quantidade_anterior')->default(0);
            $table->integer('quantidade_posterior')->default(0);
            $table->string('motivo')->nullable(); // OS, Compra, Ajuste manual
            $table->string('referencia_tipo')->nullable(); // 'os' | 'compra' | 'manual'
            $table->unsignedBigInteger('referencia_id')->nullable();
            $table->text('observacoes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estoque_movimentacoes');
    }
};
