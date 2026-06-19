<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agendamentos', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('veiculo_id')->nullable();
            $table->foreign('veiculo_id')->references('id')->on('veiculos')->nullOnDelete();
            $table->string('tipo');
            $table->date('data');
            $table->time('hora');
            $table->unsignedSmallInteger('duracao')->default(60); // minutos
            $table->enum('status', ['Agendado', 'Confirmado', 'Em andamento', 'Concluído', 'Cancelado'])->default('Agendado');
            $table->string('mecanico')->nullable();
            $table->text('observacoes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agendamentos');
    }
};
