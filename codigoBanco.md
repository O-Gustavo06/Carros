-- ============================================
-- SISTEMA DE OFICINA - Banco de dados: Carros
-- ============================================

USE `Carros`;

-- ----------------------------
-- 1. CLIENTES
-- ----------------------------
CREATE TABLE IF NOT EXISTS `clientes` (
    `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `nome`       VARCHAR(100) NOT NULL,
    `cpf`        VARCHAR(14)  UNIQUE,
    `telefone`   VARCHAR(20),
    `email`      VARCHAR(100) UNIQUE,
    `endereco`   VARCHAR(255),
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- 2. VEÍCULOS (dos clientes)
-- ----------------------------
CREATE TABLE IF NOT EXISTS `veiculos` (
    `id`          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `cliente_id`  INT UNSIGNED NOT NULL,
    `placa`       VARCHAR(10) NOT NULL UNIQUE,
    `marca`       VARCHAR(50),
    `modelo`      VARCHAR(100),
    `ano`         YEAR,
    `cor`         VARCHAR(30),
    `km_atual`    INT UNSIGNED DEFAULT 0,
    `created_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_veiculo_cliente`
        FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- 3. MECÂNICOS / FUNCIONÁRIOS
-- ----------------------------
CREATE TABLE IF NOT EXISTS `mecanicos` (
    `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `nome`       VARCHAR(100) NOT NULL,
    `cpf`        VARCHAR(14) UNIQUE,
    `telefone`   VARCHAR(20),
    `cargo`      ENUM('mecanico','eletricista','funileiro','gerente') DEFAULT 'mecanico',
    `ativo`      TINYINT(1) DEFAULT 1,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- 4. ORDENS DE SERVIÇO
-- ----------------------------
CREATE TABLE IF NOT EXISTS `ordens_servico` (
    `id`            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `veiculo_id`    INT UNSIGNED NOT NULL,
    `mecanico_id`   INT UNSIGNED,
    `status`        ENUM('aberta','em_andamento','aguardando_peca','concluida','cancelada') DEFAULT 'aberta',
    `descricao`     TEXT,
    `diagnostico`   TEXT,
    `km_entrada`    INT UNSIGNED,
    `data_entrada`  DATETIME DEFAULT CURRENT_TIMESTAMP,
    `data_previsao` DATE,
    `data_saida`    DATETIME,
    `valor_total`   DECIMAL(10,2) DEFAULT 0.00,
    `observacoes`   TEXT,
    `created_at`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_os_veiculo`
        FOREIGN KEY (`veiculo_id`) REFERENCES `veiculos`(`id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_os_mecanico`
        FOREIGN KEY (`mecanico_id`) REFERENCES `mecanicos`(`id`)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- 5. SERVIÇOS (itens da OS)
-- ----------------------------
CREATE TABLE IF NOT EXISTS `servicos` (
    `id`               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `ordem_servico_id` INT UNSIGNED NOT NULL,
    `descricao`        VARCHAR(255) NOT NULL,
    `quantidade`       DECIMAL(8,2) DEFAULT 1,
    `valor_unitario`   DECIMAL(10,2) NOT NULL,
    `valor_total`      DECIMAL(10,2) GENERATED ALWAYS AS (`quantidade` * `valor_unitario`) STORED,
    `created_at`       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_servico_os`
        FOREIGN KEY (`ordem_servico_id`) REFERENCES `ordens_servico`(`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- 6. PEÇAS / PRODUTOS
-- ----------------------------
CREATE TABLE IF NOT EXISTS `pecas` (
    `id`            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `nome`          VARCHAR(150) NOT NULL,
    `codigo`        VARCHAR(50) UNIQUE,
    `descricao`     TEXT,
    `estoque`       INT DEFAULT 0,
    `estoque_min`   INT DEFAULT 1,
    `valor_compra`  DECIMAL(10,2),
    `valor_venda`   DECIMAL(10,2),
    `created_at`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- 7. PEÇAS USADAS NA OS
-- ----------------------------
CREATE TABLE IF NOT EXISTS `os_pecas` (
    `id`               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `ordem_servico_id` INT UNSIGNED NOT NULL,
    `peca_id`          INT UNSIGNED NOT NULL,
    `quantidade`       INT UNSIGNED DEFAULT 1,
    `valor_unitario`   DECIMAL(10,2) NOT NULL,
    `created_at`       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_ospeca_os`
        FOREIGN KEY (`ordem_servico_id`) REFERENCES `ordens_servico`(`id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_ospeca_peca`
        FOREIGN KEY (`peca_id`) REFERENCES `pecas`(`id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- 8. USUÁRIOS DO SISTEMA
-- ----------------------------
CREATE TABLE IF NOT EXISTS `users` (
    `id`                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `name`              VARCHAR(100) NOT NULL,
    `email`             VARCHAR(100) NOT NULL UNIQUE,
    `password`          VARCHAR(255) NOT NULL,
    `role`              ENUM('admin','mecanico','atendente') DEFAULT 'atendente',
    `remember_token`    VARCHAR(100),
    `email_verified_at` TIMESTAMP NULL,
    `created_at`        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at`        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- DADOS DE EXEMPLO (opcional)
-- ----------------------------
INSERT INTO `clientes` (`nome`, `cpf`, `telefone`, `email`) VALUES
('João Silva',    '111.222.333-44', '(14) 99999-0001', 'joao@email.com'),
('Maria Souza',   '222.333.444-55', '(14) 99999-0002', 'maria@email.com');

INSERT INTO `mecanicos` (`nome`, `cargo`) VALUES
('Carlos Mecânico', 'mecanico'),
('Paulo Elétrica',  'eletricista');

INSERT INTO `veiculos` (`cliente_id`, `placa`, `marca`, `modelo`, `ano`, `cor`) VALUES
(1, 'ABC1D23', 'Chevrolet', 'Onix', 2020, 'Prata'),
(2, 'XYZ9W87', 'Volkswagen', 'Gol',  2018, 'Branco');

-- ============================================
-- FIM DO SCRIPT
-- ============================================