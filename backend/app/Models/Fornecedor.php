<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Fornecedor extends Model
{
    protected $table = 'fornecedores';

    protected $fillable = [
        'nome', 'cnpj', 'telefone', 'email', 'endereco', 'observacoes',
    ];

    public function compras()
    {
        return $this->hasMany(Compra::class, 'fornecedor_id');
    }
}
