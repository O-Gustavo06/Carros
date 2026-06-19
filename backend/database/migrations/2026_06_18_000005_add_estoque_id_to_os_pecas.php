<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('os_pecas', function (Blueprint $table) {
            $table->unsignedBigInteger('estoque_id')->nullable()->after('peca_id');
        });
    }

    public function down(): void
    {
        Schema::table('os_pecas', function (Blueprint $table) {
            $table->dropColumn('estoque_id');
        });
    }
};
