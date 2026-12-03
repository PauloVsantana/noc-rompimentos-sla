-- Criar tabela de incidentes para armazenamento persistente
CREATE TABLE IF NOT EXISTS dashboard_incidents (
  id VARCHAR(36) PRIMARY KEY,
  equipamento VARCHAR(255) NOT NULL,
  clientes INT NOT NULL DEFAULT 0,
  protocolo VARCHAR(100),
  localizacao TEXT,
  link_maps TEXT,
  link_smartolt TEXT,
  link_instatus TEXT,
  prazo_minutos INT NOT NULL DEFAULT 60,
  criado_em BIGINT NOT NULL,
  prazo_final BIGINT NOT NULL,
  status ENUM('ativo', 'finalizado') NOT NULL DEFAULT 'ativo',
  finalizado_em BIGINT,
  print_zabbix LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_criado_em (criado_em),
  INDEX idx_prazo_final (prazo_final)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
