#include "analytics_repository.h"

#include <sqlite3.h>

#include <string_view>
#include <vector>

namespace shortener {

namespace {
constexpr const char* kInsertClickSql =
    "INSERT INTO clicks(url_id, accessed_at, user_agent) "
    "VALUES(?, datetime('now'), ?);";
constexpr const char* kSelectUrlSql =
    "SELECT id, long_url, created_at FROM urls WHERE id = ?;";
constexpr const char* kCountClicksSql =
    "SELECT COUNT(*) FROM clicks WHERE url_id = ?;";
constexpr const char* kSelectHistorySql =
    "SELECT accessed_at, user_agent FROM clicks "
    "WHERE url_id = ? ORDER BY accessed_at DESC;";
}  // namespace

bool AnalyticsRepository::logClick(std::uint64_t url_id, std::string_view user_agent) {
    auto stmt = db_.prepare(kInsertClickSql);
    if (!stmt) {
        return false;
    }
    sqlite3_bind_int64(stmt.get(), 1, static_cast<sqlite3_int64>(url_id));
    sqlite3_bind_text(stmt.get(), 2, user_agent.data(),
                      static_cast<int>(user_agent.size()), SQLITE_TRANSIENT);

    const int rc = sqlite3_step(stmt.get());
    return rc == SQLITE_DONE;
}

std::optional<AnalyticsResult> AnalyticsRepository::fetchAnalytics(std::uint64_t url_id) {
    auto url = fetchUrl(url_id);
    if (!url) {
        return std::nullopt;
    }

    AnalyticsResult result;
    result.url = *url;
    result.click_count = fetchClickCount(url_id);
    result.history = fetchHistory(url_id);
    return result;
}

std::optional<UrlRecord> AnalyticsRepository::fetchUrl(std::uint64_t url_id) {
    auto stmt = db_.prepare(kSelectUrlSql);
    if (!stmt) {
        return std::nullopt;
    }
    sqlite3_bind_int64(stmt.get(), 1, static_cast<sqlite3_int64>(url_id));

    const int rc = sqlite3_step(stmt.get());
    if (rc == SQLITE_ROW) {
        UrlRecord record;
        record.id = static_cast<std::uint64_t>(sqlite3_column_int64(stmt.get(), 0));
        const unsigned char* long_url_text = sqlite3_column_text(stmt.get(), 1);
        const unsigned char* created_at_text = sqlite3_column_text(stmt.get(), 2);
        record.long_url = long_url_text != nullptr
                              ? reinterpret_cast<const char*>(long_url_text)
                              : "";
        record.created_at = created_at_text != nullptr
                                ? reinterpret_cast<const char*>(created_at_text)
                                : "";
        return record;
    }
    return std::nullopt;
}

std::uint64_t AnalyticsRepository::fetchClickCount(std::uint64_t url_id) {
    auto stmt = db_.prepare(kCountClicksSql);
    if (!stmt) {
        return 0;
    }
    sqlite3_bind_int64(stmt.get(), 1, static_cast<sqlite3_int64>(url_id));

    const int rc = sqlite3_step(stmt.get());
    if (rc == SQLITE_ROW) {
        return static_cast<std::uint64_t>(sqlite3_column_int64(stmt.get(), 0));
    }
    return 0;
}

std::vector<ClickEntry> AnalyticsRepository::fetchHistory(std::uint64_t url_id) {
    std::vector<ClickEntry> history;

    auto stmt = db_.prepare(kSelectHistorySql);
    if (!stmt) {
        return history;
    }
    sqlite3_bind_int64(stmt.get(), 1, static_cast<sqlite3_int64>(url_id));

    int rc = SQLITE_OK;
    while ((rc = sqlite3_step(stmt.get())) == SQLITE_ROW) {
        ClickEntry entry;
        const unsigned char* accessed_at_text = sqlite3_column_text(stmt.get(), 0);
        const unsigned char* user_agent_text = sqlite3_column_text(stmt.get(), 1);
        entry.accessed_at = accessed_at_text != nullptr
                                ? reinterpret_cast<const char*>(accessed_at_text)
                                : "";
        entry.user_agent = user_agent_text != nullptr
                                ? reinterpret_cast<const char*>(user_agent_text)
                                : "";
        history.push_back(std::move(entry));
    }
    return history;
}

}  // namespace shortener

