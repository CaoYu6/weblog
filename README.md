# Weblog

A minimal, modern personal blog built with Spring Boot 3 + Next.js 14 App Router + PostgreSQL.

## Features

- 📝 **Article Management** — Markdown editor with live preview, draft/published status, cover images
- 👤 **User System** — Registration, JWT authentication, role-based access (USER/ADMIN)
- 💬 **Comments** — Authenticated users can comment; no approval needed
- 🏷️ **Categories & Tags** — Single-level categories, multi-tag articles
- 🔍 **Full-text Search** — PostgreSQL tsvector-powered search with relevance ranking
- 🖼️ **Image Upload** — Built-in file upload for article covers and inline images
- 📱 **Responsive Design** — Clean Tailwind CSS UI that works on all devices
- 🔒 **Security** — BCrypt passwords, JWT tokens, CORS protection, input validation

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Spring Boot 3.2, Spring Data JPA, Flyway, Spring Security |
| Frontend | Next.js 14 (App Router), React Server Components, Tailwind CSS |
| Database | PostgreSQL 16 (with full-text search) |
| Auth | JWT (HS256), BCrypt password hashing |
| Deployment | Docker Compose |

## Quick Start

```bash
cd C:\Users\31168\Project\weblog
docker compose up -d --build
```

Services will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8080/api
- **Database**: localhost:5432 (user: `weblog`, password: `weblog_secret_change_me`)

### Default Admin Account

| Field | Value |
|-------|-------|
| Email | admin@weblog.com |
| Password | admin123 |
| Username | admin |

⚠️ **Change the default password immediately after first login!**

## Project Structure

```
weblog/
├── docker-compose.yml          # PostgreSQL + Backend + Frontend
├── backend/
│   ├── pom.xml                 # Spring Boot 3.2 dependencies
│   ├── Dockerfile              # Eclipse Temurin 21 multi-stage build
│   └── src/main/
│       ├── java/com/weblog/
│       │   ├── WeblogApplication.java
│       │   ├── config/         # JWT, Security, WebMvc configs
│       │   ├── controller/     # REST API controllers
│       │   ├── dto/            # Request/Response records
│       │   ├── entity/         # JPA entities
│       │   ├── exception/      # Global exception handler
│       │   ├── repository/     # Spring Data repositories
│       │   └── service/        # Business logic services
│       └── resources/
│           ├── application.yml
│           └── db/migration/   # Flyway SQL migrations
└── frontend/
    ├── package.json            # Next.js 14 + Tailwind
    ├── Dockerfile              # Node 20 standalone output
    └── src/
        ├── app/                # Pages (App Router)
        ├── components/         # Reusable UI components
        ├── hooks/              # Custom React hooks
        └── lib/                # API client & utilities
```

## API Endpoints

### Authentication
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | - | Register new user |
| POST | `/api/auth/login` | - | Login, returns JWT token |

### Users
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/users/me` | USER+ | Get current user profile |
| PUT | `/api/users/me` | USER+ | Update profile |
| GET | `/api/users/{username}` | - | Public profile |

### Articles
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/articles` | - | List published articles (paginated) |
| GET | `/api/articles/{slug}` | - | Article detail |
| POST | `/api/articles` | ADMIN | Create article |
| PUT | `/api/articles/{slug}` | ADMIN | Update article |
| DELETE | `/api/articles/{slug}` | ADMIN | Delete article |

### Categories
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/categories` | - | List categories with article counts |
| POST | `/api/categories` | ADMIN | Create category |
| PUT | `/api/categories/{id}` | ADMIN | Update category |
| DELETE | `/api/categories/{id}` | ADMIN | Delete category |

### Comments
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/articles/{slug}/comments` | - | List comments |
| POST | `/api/articles/{slug}/comments` | USER+ | Add comment |
| DELETE | `/api/comments/{id}` | OWNER/ADMIN | Delete comment |

### Search & Upload
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/search?q={query}` | - | Full-text search |
| POST | `/api/upload` | USER+ | Upload image (max 5MB) |

## Development

### Backend
```bash
cd backend
./mvnw spring-boot:run
```

### Frontend
```bash
cd frontend
pnpm install
pnpm dev
```

## Environment Variables

### Backend
| Variable | Default | Description |
|----------|---------|-------------|
| SPRING_DATASOURCE_URL | jdbc:postgresql://localhost:5432/weblog | Database URL |
| SPRING_DATASOURCE_USERNAME | weblog | DB username |
| SPRING_DATASOURCE_PASSWORD | weblog_secret_change_me | DB password |
| JWT_SECRET | weblog-secret-change-me | JWT signing key |
| SERVER_PORT | 8080 | Server port |

### Frontend
| Variable | Default | Description |
|----------|---------|-------------|
| NEXT_PUBLIC_API_URL | http://localhost:8080/api | Backend API URL |

## License

MIT
