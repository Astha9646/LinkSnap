// Domain models for URL and analytics rows.
#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace shortener {

struct UrlRecord {
    std::uint64_t id{};
    std::string long_url;
    std::string created_at;
};

struct ClickEntry {
    std::string accessed_at;
    std::string user_agent;
};

struct AnalyticsResult {
    UrlRecord url;
    std::uint64_t click_count{};
    std::vector<ClickEntry> history;
};

}  // namespace shortener

