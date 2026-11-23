-- Preserve all existing transfer records; support event -> Central Warehouse transfers.
ALTER TABLE stock_transfers
 MODIFY source_warehouse_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
 MODIFY target_store_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
 ADD source_store_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
 ADD target_warehouse_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
 ADD request_hash CHAR(64) NULL,
 ADD CONSTRAINT fk_return_source_store FOREIGN KEY (source_store_id) REFERENCES stores(id) ON DELETE RESTRICT,
 ADD CONSTRAINT fk_return_target_warehouse FOREIGN KEY (target_warehouse_id) REFERENCES warehouses(id) ON DELETE RESTRICT,
 ADD CONSTRAINT chk_transfer_direction CHECK (
  (source_warehouse_id IS NOT NULL AND target_store_id IS NOT NULL AND source_store_id IS NULL AND target_warehouse_id IS NULL)
  OR (source_store_id IS NOT NULL AND target_warehouse_id IS NOT NULL AND source_warehouse_id IS NULL AND target_store_id IS NULL)
 );

-- Record the retail snapshot on event returns, including clean installations.
ALTER TABLE stock_transfer_items ADD COLUMN IF NOT EXISTS retail_unit_price_snapshot DECIMAL(14,2) NULL;
