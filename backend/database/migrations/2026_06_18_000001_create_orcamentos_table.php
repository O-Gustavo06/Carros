<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orcamentos', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('veiculo_id')->nullable();
            $table->foreign('veiculo_id')->references('id')->on('veiculos')->nullOnDelete();
            $table->enum('status', ['Pendente', 'Aprovado', 'Recusado', 'Convertido'])->default('Pendente');
            $table->text('diagnostico')->nullable();
            $table->text('observacoes')->nullable();
            $table->string('forma_pagamento')->nullable();
            $table->date('validade')->nullable();
            $table->decimal('valor_total', 12, 2)->default(0);
            $table->unsignedBigInteger('ordem_servico_id')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orcamentos');
    }
};
