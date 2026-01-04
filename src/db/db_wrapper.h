// SQLite RAII wrapper.
// Responsibilities:
// - Own the sqlite3 connection.
// - Enable WAL mode for better concurrency.
// - Initialize schema idempotently.
// - Provide prepared-statement factory with thread-safe access.
#pragma once

#include <mutex>
#include <optional>
#include <string>
#include <string_view>

#include <sqlite3.h>

namespace shortener {

class DbWrapper {
public:
    DbWrapper(const DbWrapper&) = delete;
    DbWrapper& operator=(const DbWrapper&) = delete;
    DbWrapper(DbWrapper&&) = delete;
    DbWrapper& operator=(DbWrapper&&) = delete;

    explicit DbWrapper(const std::string& db_path);
    ~DbWrapper();

    // Returns true if the connection opened successfully.
    bool isOpen() const noexcept;

    // Enable WAL + create schema. Safe to call multiple times.
    bool initialize();

    // Statement RAII alias.
    struct StatementDeleter {
        void operator()(sqlite3_stmt* stmt) const noexcept;
    };
    using StatementPtr = std::unique_ptr<sqlite3_stmt, StatementDeleter>;

    // Prepare a statement with thread-safe access.
    // Returns nullptr on failure; check lastError().
    StatementPtr prepare(std::string_view sql);

    // Execute simple statements (no bindings). Thread-safe.
    bool execute(std::string_view sql);

    // Expose raw handle for lower-level uses (read-only).
    sqlite3* raw() const noexcept { return db_.get(); }

    // Last error message for logging/debugging.
    std::string lastError() const;

    // Shared mutex for callers that need a larger critical section.
    std::mutex& mutex() noexcept { return mutex_; }

private:
    struct ConnectionDeleter {
        void operator()(sqlite3* db) const noexcept;
    };

    bool open(const std::string& db_path);
    bool enableWalMode();
    bool createSchema();
    bool execUnlocked(std::string_view sql);
    void setLastError(const char* message);

    std::unique_ptr<sqlite3, ConnectionDeleter> db_{nullptr};
    mutable std::mutex mutex_;
    std::string last_error_;
};

}  // namespace shortener

