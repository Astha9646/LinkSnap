// Analytics repository for logging clicks and retrieving aggregates.
#pragma once

#include <cstdint>
#include <optional>
#include <string_view>

#include "../db/db_wrapper.h"
#include "../models/url_record.h"

namespace shortener {

class AnalyticsRepository {
public:
    explicit AnalyticsRepository(DbWrapper& db) : db_(db) {}

    bool logClick(std::uint64_t url_id, std::string_view user_agent);

    // Returns analytics for a URL id; nullopt if URL missing.
    std::optional<AnalyticsResult> fetchAnalytics(std::uint64_t url_id);

private:
    std::optional<UrlRecord> fetchUrl(std::uint64_t url_id);
    std::uint64_t fetchClickCount(std::uint64_t url_id);
    std::vector<ClickEntry> fetchHistory(std::uint64_t url_id);

    DbWrapper& db_;
};

}  // namespace shortener

