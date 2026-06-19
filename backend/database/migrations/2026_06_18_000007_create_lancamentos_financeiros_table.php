<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lancamentos_financeiros', function (Blueprint $table) {
            $table->id();
            $table->enum('tipo', ['receita', 'despesa']);
            $table->string('categoria')->default('Outros'); // OS, Compra, Outro
            $table->decimal('valor', 14, 2);
            $table->string('descricao');
            $table->date('data');
            $table->string('forma_pagamento')->nullable();
            $table->enum('status', ['confirmado', 'pendente'])->default('confirmado');
            $table->string('referencia_tipo')->nullable(); // 'os' | 'compra'
            $table->unsignedBigInteger('referencia_id')->nullable();
            $table->text('observacoes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lancamentos_financeiros');
    }
};
