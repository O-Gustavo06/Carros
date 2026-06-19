<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Estoque extends Model
{
    protected $table = 'estoque';

    protected $fillable = [
        'codigo', 'nome', 'categoria', 'quantidade', 'quantidade_minima',
        'preco_custo', 'preco_venda', 'descricao',
    ];

    protected $casts = [
        'quantidade'       => 'integer',
        'quantidade_minima' => 'integer',
        'preco_custo'      => 'decimal:2',
        'preco_venda'      => 'decimal:2',
    ];

    // Acessors para o frontend (usa nomes em português mais curtos)
    public function getEstoqueAttribute(): int   { return $this->quantidade; }
    public function getMinimoAttribute(): int    { return $this->quantidade_minima; }
    public function getCustoAttribute(): float   { return (float) $this->preco_custo; }
    public function getVendaAttribute(): float   { return (float) $this->preco_venda; }

    protected $appends = ['estoque', 'minimo', 'custo', 'venda'];
    protected $hidden  = ['quantidade', 'quantidade_minima', 'preco_custo', 'preco_venda'];
}
