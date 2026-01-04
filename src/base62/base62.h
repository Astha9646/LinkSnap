// Base62 encoder/decoder utilities.
// Stateless, thread-safe, and test-friendly. Encodes uint64_t ids to a short
// string and decodes back with validation.
#pragma once

#include <cstdint>
#include <optional>
#include <string>
#include <string_view>

namespace shortener {

class Base62 {
public:
    // Encodes a non-negative integer to Base62. Deterministic and total for uint64_t.
    static std::string encode(std::uint64_t value);

    // Decodes a Base62 string to an integer. Returns std::nullopt on invalid
    // characters or overflow to keep callers explicit about failures.
    static std::optional<std::uint64_t> decode(std::string_view input);
};

}  // namespace shortener

