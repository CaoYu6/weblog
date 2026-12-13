-- Users
CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    nickname    VARCHAR(100),
    bio         VARCHAR(500),
    avatar_url  VARCHAR(500),
    role        VARCHAR(20)  NOT NULL DEFAULT 'USER',
    created_at  TIMESTAMPTZ  DEFAULT NOW()
);

-- Categories
CREATE TABLE categories (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(50) NOT NULL UNIQUE,
    slug       VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add columns to articles
ALTER TABLE articles ADD COLUMN category_id BIGINT REFERENCES categories(id);
ALTER TABLE articles ADD COLUMN author_id   BIGINT NOT NULL REFERENCES users(id) DEFAULT 1;
ALTER TABLE articles ADD COLUMN status      VARCHAR(20) NOT NULL DEFAULT 'draft';
ALTER TABLE articles RENAME COLUMN cover_image_url TO cover_image;
ALTER TABLE articles DROP COLUMN published;

-- Comments
CREATE TABLE comments (
    id         BIGSERIAL PRIMARY KEY,
    article_id BIGINT      NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content    TEXT        NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_comments_article ON comments(article_id, created_at);

-- Indexes
CREATE INDEX idx_articles_status_published ON articles(status, published_at DESC);
CREATE INDEX idx_categories_slug ON categories(slug);

-- Full-text search
ALTER TABLE articles ADD COLUMN search_vector tsvector;
CREATE INDEX idx_articles_search ON articles USING GIN(search_vector);

CREATE OR REPLACE FUNCTION update_search_vector() RETURNS trigger AS $$
BEGIN
    NEW.search_vector := to_tsvector('english', coalesce(NEW.title,'') || ' ' || coalesce(NEW.content,''));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_search_vector
    BEFORE INSERT OR UPDATE ON articles
    FOR EACH ROW EXECUTE FUNCTION update_search_vector();

-- Insert default admin user (password: admin123 BCrypt hash)
INSERT INTO users (username, email, password, nickname, role) VALUES
('admin', 'admin@weblog.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Admin', 'ADMIN');

-- Insert default category
INSERT INTO categories (name, slug) VALUES ('Uncategorized', 'uncategorized');
