// URL repository for CRUD and lookups.
// Encapsulates prepared statements and idempotent insert (long_url unique).
#pragma once

#include <optional>
#include <string_view>

#include "../db/db_wrapper.h"
#include "../models/url_record.h"

namespace shortener {

class UrlRepository {
public:
    explicit UrlRepository(DbWrapper& db) : db_(db) {}

    // Returns existing record if long_url already stored; otherwise inserts new.
    std::optional<UrlRecord> createOrGet(std::string_view long_url);

    std::optional<UrlRecord> findById(std::uint64_t id);
    std::optional<UrlRecord> findByLongUrl(std::string_view long_url);

private:
    std::optional<UrlRecord> mapRow(sqlite3_stmt* stmt);

    DbWrapper& db_;
};

}  // namespace shortener

