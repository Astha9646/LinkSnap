#include "url_repository.h"

#include <sqlite3.h>

#include <optional>
#include <string_view>

namespace shortener {

namespace {
constexpr const char* kInsertSql =
    "INSERT INTO urls(long_url) VALUES(?);";
constexpr const char* kSelectByIdSql =
    "SELECT id, long_url, created_at FROM urls WHERE id = ?;";
constexpr const char* kSelectByLongUrlSql =
    "SELECT id, long_url, created_at FROM urls WHERE long_url = ?;";
}  // namespace

std::optional<UrlRecord> UrlRepository::createOrGet(std::string_view long_url) {
    auto stmt = db_.prepare(kInsertSql);
    if (!stmt) {
        return std::nullopt;
    }
    sqlite3_bind_text(stmt.get(), 1, long_url.data(),
                      static_cast<int>(long_url.size()), SQLITE_TRANSIENT);

    const int rc = sqlite3_step(stmt.get());
    if (rc == SQLITE_DONE) {
        const auto id = static_cast<std::uint64_t>(sqlite3_last_insert_rowid(db_.raw()));
        return UrlRecord{id, std::string(long_url), ""};  // created_at fetched below if needed
    }

    if (rc == SQLITE_CONSTRAINT) {
        return findByLongUrl(long_url);
    }

    return std::nullopt;
}

std::optional<UrlRecord> UrlRepository::findById(std::uint64_t id) {
    auto stmt = db_.prepare(kSelectByIdSql);
    if (!stmt) {
        return std::nullopt;
    }
    sqlite3_bind_int64(stmt.get(), 1, static_cast<sqlite3_int64>(id));

    const int rc = sqlite3_step(stmt.get());
    if (rc == SQLITE_ROW) {
        return mapRow(stmt.get());
    }
    return std::nullopt;
}

std::optional<UrlRecord> UrlRepository::findByLongUrl(std::string_view long_url) {
    auto stmt = db_.prepare(kSelectByLongUrlSql);
    if (!stmt) {
        return std::nullopt;
    }
    sqlite3_bind_text(stmt.get(), 1, long_url.data(),
                      static_cast<int>(long_url.size()), SQLITE_TRANSIENT);

    const int rc = sqlite3_step(stmt.get());
    if (rc == SQLITE_ROW) {
        return mapRow(stmt.get());
    }
    return std::nullopt;
}

std::optional<UrlRecord> UrlRepository::mapRow(sqlite3_stmt* stmt) {
    UrlRecord record;
    record.id = static_cast<std::uint64_t>(sqlite3_column_int64(stmt, 0));
    const unsigned char* long_url_text = sqlite3_column_text(stmt, 1);
    const unsigned char* created_at_text = sqlite3_column_text(stmt, 2);
    record.long_url = long_url_text != nullptr
                          ? reinterpret_cast<const char*>(long_url_text)
                          : "";
    record.created_at = created_at_text != nullptr
                            ? reinterpret_cast<const char*>(created_at_text)
                            : "";
    return record;
}

}  // namespace shortener

