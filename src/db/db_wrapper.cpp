#include "db_wrapper.h"

#include <utility>

namespace {

// Busy timeout in milliseconds to reduce SQLITE_BUSY under light contention.
constexpr int kBusyTimeoutMs = 3000;

}  // namespace

namespace shortener {

DbWrapper::DbWrapper(const std::string& db_path) { open(db_path); }

DbWrapper::~DbWrapper() = default;

bool DbWrapper::isOpen() const noexcept { return db_ != nullptr; }

bool DbWrapper::initialize() {
    if (!isOpen()) {
        return false;
    }
    std::lock_guard<std::mutex> lock(mutex_);
    return enableWalMode() && createSchema();
}

void DbWrapper::StatementDeleter::operator()(sqlite3_stmt* stmt) const noexcept {
    if (stmt != nullptr) {
        sqlite3_finalize(stmt);
    }
}

void DbWrapper::ConnectionDeleter::operator()(sqlite3* db) const noexcept {
    if (db != nullptr) {
        sqlite3_close(db);
    }
}

DbWrapper::StatementPtr DbWrapper::prepare(std::string_view sql) {
    std::lock_guard<std::mutex> lock(mutex_);
    if (!db_) {
        setLastError("Database not open");
        return nullptr;
    }

    sqlite3_stmt* stmt = nullptr;
    const int rc = sqlite3_prepare_v2(db_.get(), sql.data(),
                                      static_cast<int>(sql.size()), &stmt,
                                      nullptr);
    if (rc != SQLITE_OK) {
        setLastError(sqlite3_errmsg(db_.get()));
        return nullptr;
    }
    return StatementPtr(stmt);
}

bool DbWrapper::execute(std::string_view sql) {
    std::lock_guard<std::mutex> lock(mutex_);
    return execUnlocked(sql);
}

bool DbWrapper::open(const std::string& db_path) {
    sqlite3* raw_db = nullptr;
    const int rc = sqlite3_open(db_path.c_str(), &raw_db);
    if (rc != SQLITE_OK) {
        setLastError(sqlite3_errmsg(raw_db));
        if (raw_db != nullptr) {
            sqlite3_close(raw_db);
        }
        return false;
    }

    db_.reset(raw_db);
    sqlite3_busy_timeout(db_.get(), kBusyTimeoutMs);
    return true;
}

bool DbWrapper::enableWalMode() {
    return execUnlocked("PRAGMA journal_mode=WAL;") &&
           execUnlocked("PRAGMA synchronous=NORMAL;") &&
           execUnlocked("PRAGMA foreign_keys=ON;");
}

bool DbWrapper::createSchema() {
    // Idempotent schema creation; safe on existing DB.
    const char* sql_urls =
        "CREATE TABLE IF NOT EXISTS urls ("
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "  long_url TEXT NOT NULL UNIQUE,"
        "  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP"
        ");";

    const char* sql_clicks =
        "CREATE TABLE IF NOT EXISTS clicks ("
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "  url_id INTEGER NOT NULL,"
        "  accessed_at TEXT NOT NULL,"
        "  user_agent TEXT,"
        "  FOREIGN KEY(url_id) REFERENCES urls(id) ON DELETE CASCADE"
        ");";

    return execUnlocked(sql_urls) && execUnlocked(sql_clicks);
}

bool DbWrapper::execUnlocked(std::string_view sql) {
    char* err_msg = nullptr;
    const int rc = sqlite3_exec(db_.get(), sql.data(), nullptr, nullptr, &err_msg);
    if (rc != SQLITE_OK) {
        setLastError(err_msg != nullptr ? err_msg : sqlite3_errmsg(db_.get()));
        if (err_msg != nullptr) {
            sqlite3_free(err_msg);
        }
        return false;
    }
    return true;
}

std::string DbWrapper::lastError() const { return last_error_; }

void DbWrapper::setLastError(const char* message) {
    last_error_ = message != nullptr ? message : "Unknown SQLite error";
}

}  // namespace shortener

