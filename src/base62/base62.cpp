#include "base62.h"

#include <algorithm>
#include <array>
#include <limits>

namespace {

constexpr std::string_view kAlphabet =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
constexpr std::size_t kBase = kAlphabet.size();

// Build reverse lookup table once to validate and decode in O(1) per char.
constexpr std::array<int, 256> buildReverseLookup() {
    std::array<int, 256> table{};
    table.fill(-1);
    for (std::size_t i = 0; i < kAlphabet.size(); ++i) {
        table[static_cast<unsigned char>(kAlphabet[i])] =
            static_cast<int>(i);
    }
    return table;
}

constexpr std::array<int, 256> kReverseLookup = buildReverseLookup();

}  // namespace

namespace shortener {

std::string Base62::encode(std::uint64_t value) {
    if (value == 0) {
        return std::string(1, kAlphabet[0]);
    }

    // 11 chars are enough for any uint64_t in Base62 (log_62(2^64) ≈ 10.7).
    std::string encoded;
    encoded.reserve(11);

    while (value > 0) {
        const auto remainder = static_cast<std::size_t>(value % kBase);
        encoded.push_back(kAlphabet[remainder]);
        value /= kBase;
    }

    std::reverse(encoded.begin(), encoded.end());
    return encoded;
}

std::optional<std::uint64_t> Base62::decode(std::string_view input) {
    if (input.empty()) {
        return std::nullopt;  // Reject empty strings to avoid silent zero.
    }

    std::uint64_t value = 0;
    for (const char ch : input) {
        const int digit = kReverseLookup[static_cast<unsigned char>(ch)];
        if (digit < 0) {
            return std::nullopt;  // Invalid character for Base62 alphabet.
        }

        // Detect overflow before it happens: value = value * kBase + digit.
        if (value >
            (std::numeric_limits<std::uint64_t>::max() -
             static_cast<std::uint64_t>(digit)) /
                kBase) {
            return std::nullopt;
        }

        value = value * kBase + static_cast<std::uint64_t>(digit);
    }

    return value;
}

}  // namespace shortener

