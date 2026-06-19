# Sistema de Gestão de Oficina — AutoCenter

## Visão Geral

Sistema ERP completo para oficinas mecânicas, composto por backend Laravel 11 (API REST) e frontend React (Vite). Todos os módulos são integrados: movimentações de estoque, lançamentos financeiros e compras propagam seus efeitos automaticamente para todos os demais módulos.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Backend | Laravel 11, PHP 8.x, MySQL (XAMPP) |
| Frontend | React 18, Vite, TailwindCSS |
| Estado | @tanstack/react-query |
| Formulários | react-hook-form + useFieldArray |
| Gráficos | recharts |
| Notificações | react-hot-toast |

**URLs de desenvolvimento**
- Backend: `http://localhost:8000` → `php artisan serve --host=localhost --port=8000`
- Frontend: `http://localhost:5173` → `npm run dev`

---

## Módulos Implementados

### Principal
- **Dashboard** — métricas em tempo real, gráficos de receita × despesa por mês, OS recentes, alertas de estoque
- **Agendamentos** — CRUD com filtro por intervalo de datas

### Cadastros
- **Proprietários** — CRUD completo
- **Veículos** — CRUD com vínculo ao proprietário; histórico de todas as OS por veículo

### Serviços
- **Catálogo de Peças** — tabela de referência de serviços/peças padrão
- **Orçamentos** — criação com itens; botão "Converter em OS" copia serviços/peças automaticamente
- **Ordens de Serviço** — CRUD com itens (serviços + peças); ao adicionar peça mostra seletor do estoque com preço e código preenchidos; ao concluir a OS dispara baixa de estoque + lançamento financeiro

### Gestão
- **Estoque** — CRUD; código gerado automaticamente (`P0001`, `P0002`…); categoria por select; movimentação manual (entrada/saída) com histórico completo
- **Compras** — registro com múltiplos itens; seleciona produto do estoque; ao salvar atualiza estoque + custo médio ponderado + lançamento de despesa
- **Financeiro** — lançamentos por mês/ano; saldo (lucro); fluxo diário em gráfico de barras; criação manual; exclusão apenas de lançamentos manuais

---

## Integrações Automáticas

```
OS concluída (status → "Concluída")
  ├── Baixa estoque de cada peça vinculada  (EstoqueService::saida)
  └── Cria lançamento de RECEITA            (EstoqueService::receita)

Compra registrada
  ├── Incrementa estoque de cada produto    (EstoqueService::entrada)
  ├── Atualiza custo médio ponderado
  └── Cria lançamento de DESPESA            (EstoqueService::despesa)

Movimentação manual de estoque
  └── Registra histórico em estoque_movimentacoes
```

---

## Banco de Dados

### Tabelas legadas (pré-existentes)
| Tabela | Observação |
|---|---|
| `clientes` | IDs `int unsigned` |
| `veiculos` | IDs `int unsigned` — FKs devem usar `unsignedInteger` |
| `ordens_servico` | |
| `servicos` | |
| `os_pecas` | coluna `estoque_id` adicionada neste projeto |
| `pecas` | |
| `mecanicos` | |

### Novas tabelas criadas
| Tabela | Propósito |
|---|---|
| `owners` | Proprietários |
| `vehicles` | Veículos (modelo novo) |
| `service_orders` | OS (modelo novo) |
| `service_items` | Itens das OS |
| `orcamentos` | Orçamentos |
| `orcamento_itens` | Itens dos orçamentos |
| `agendamentos` | Agendamentos |
| `estoque` | Produtos em estoque |
| `estoque_movimentacoes` | Histórico de entradas/saídas |
| `lancamentos_financeiros` | Receitas e despesas |
| `fornecedores` | Fornecedores |
| `compras` | Compras de mercadoria |
| `compra_itens` | Itens das compras |

---

## Estrutura de Arquivos (novos/modificados)

### Backend
```
app/
  Services/
    EstoqueService.php              ← serviço central (entrada, saida, receita, despesa)
  Models/
    Estoque.php
    EstoqueMovimentacao.php
    LancamentoFinanceiro.php
    Fornecedor.php
    Compra.php
    CompraItem.php
    Orcamento.php
    OrcamentoItem.php
    Agendamento.php
  Http/Controllers/Api/
    DashboardController.php
    EstoqueController.php
    CompraController.php
    LancamentoController.php
    FornecedorController.php
    OrcamentoController.php
    AgendamentoController.php
    ServiceOrderController.php      ← modificado: finalização integrada
    ServiceItemController.php       ← modificado: aceita estoque_id
routes/
  api.php                           ← todas as rotas registradas
```

### Frontend
```
src/
  services/index.js                 ← todas as chamadas à API
  App.jsx                           ← rotas + navegação lateral
  pages/
    Dashboard.jsx
    Financeiro.jsx
    Estoque.jsx
    Compras.jsx
    OrdensServico.jsx               ← seletor de produto do estoque
    Orcamentos.jsx
    Agendamentos.jsx
```

---

## Rotas API

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/dashboard` | Métricas gerais |
| CRUD | `/api/owners` | Proprietários |
| CRUD | `/api/vehicles` | Veículos |
| CRUD | `/api/service-orders` | Ordens de Serviço |
| CRUD | `/api/service-orders/{id}/items` | Itens da OS |
| CRUD | `/api/orcamentos` | Orçamentos |
| POST | `/api/orcamentos/{id}/converter` | Converter orçamento em OS |
| CRUD | `/api/agendamentos` | Agendamentos |
| CRUD | `/api/estoque` | Estoque |
| POST | `/api/estoque/{id}/movimentar` | Movimentação manual |
| GET | `/api/estoque/{id}/historico` | Histórico de movimentações |
| CRUD | `/api/compras` | Compras |
| CRUD | `/api/lancamentos` | Lançamentos financeiros |
| CRUD | `/api/fornecedores` | Fornecedores |

---

## Observações Técnicas

- **FK incompatibilidade**: tabelas legadas usam `int unsigned`; novas FKs para `veiculos.id` usam `unsignedInteger()` em vez de `unsignedBigInteger()`
- **Código de produto**: gerado automaticamente no backend como `P` + ID com 4 dígitos (`P0001`); o usuário não preenche
- **Prevenção de duplicatas**: `finalizarOS()` verifica `referencia_tipo='os'` antes de criar lançamento — evita duplicatas se OS for finalizada mais de uma vez
- **EstoqueService**: todas as operações de estoque e financeiro passam por este serviço central, garantindo consistência entre módulos
