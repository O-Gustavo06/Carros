<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('os_pecas', function (Blueprint $table) {
            $table->boolean('estoque_baixado')->default(false)->after('estoque_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('os_pecas', function (Blueprint $table) {
            $table->dropColumn('estoque_baixado');
        });
    }
};
