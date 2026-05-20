export const CREATE_TABLES = `
  CREATE TABLE IF NOT EXISTS issuers (
    address TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    website TEXT,
    registration_date INTEGER NOT NULL,
    status TEXT DEFAULT 'Active',
    is_verified INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cert_id INTEGER NOT NULL,
    cert_hash TEXT NOT NULL UNIQUE,
    issuer_address TEXT NOT NULL REFERENCES issuers(address),
    recipient_address TEXT NOT NULL,
    cert_type INTEGER NOT NULL,
    program_name TEXT NOT NULL,
    issued_date INTEGER NOT NULL,
    expiry_date INTEGER DEFAULT 0,
    status TEXT DEFAULT 'Valid',
    metadata_uri TEXT,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE INDEX IF NOT EXISTS idx_certificates_issuer ON certificates(issuer_address);
  CREATE INDEX IF NOT EXISTS idx_certificates_recipient ON certificates(recipient_address);
  CREATE INDEX IF NOT EXISTS idx_certificates_hash ON certificates(cert_hash);
  CREATE INDEX IF NOT EXISTS idx_certificates_status ON certificates(status);

  CREATE TABLE IF NOT EXISTS revocations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    certificate_id INTEGER NOT NULL REFERENCES certificates(cert_id),
    revocation_date INTEGER NOT NULL,
    reason TEXT NOT NULL,
    revoked_by TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE INDEX IF NOT EXISTS idx_revocations_certificate ON revocations(certificate_id);

  CREATE TABLE IF NOT EXISTS recipients (
    address TEXT PRIMARY KEY,
    did TEXT,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT NOT NULL REFERENCES issuers(address),
    from_agent TEXT NOT NULL,
    to_agent TEXT NOT NULL,
    value INTEGER NOT NULL,
    tx_hash TEXT,
    proof_of_payment TEXT,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE INDEX IF NOT EXISTS idx_feedback_agent ON feedback(agent_id);

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_address TEXT NOT NULL,
    to_address TEXT NOT NULL,
    amount TEXT NOT NULL,
    token_address TEXT NOT NULL,
    tx_hash TEXT NOT NULL,
    purpose TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch())
  );
`;
