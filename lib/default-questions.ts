import { Question, Round } from "@/types";

export const DEFAULT_ROUNDS: Round[] = [
  {
    id: "round-1",
    name: "Round 1",
    order: 1,
    questionsTarget: 3,
    description: "Level 1 – Easy initiation trials testing arithmetic, conditional branching, and basic comparisons.",
    createdAt: 1700000000001,
    updatedAt: 1700000000001,
  },
  {
    id: "round-2",
    name: "Round 2",
    order: 2,
    questionsTarget: 3,
    description: "Level 2 – Medium intermediate trials testing number reversal, palindromic symmetry, and string vowel analysis.",
    createdAt: 1700000000002,
    updatedAt: 1700000000002,
  },
  {
    id: "round-3",
    name: "Round 3",
    order: 3,
    questionsTarget: 3,
    description: "Level 3 – Hard championship trials testing primality testing, array deduplication, and order statistics.",
    createdAt: 1700000000003,
    updatedAt: 1700000000003,
  },
];

export const DEFAULT_QUESTIONS: Question[] = [
  // =========================================================================
  // LEVEL 1 – EASY (ROUND 1)
  // =========================================================================

  // 1. Check whether a number is Even or Odd
  {
    id: "q-101-even-odd",
    title: "Check Even or Odd Number",
    roundId: "round-1",
    roundName: "Round 1",
    difficulty: "Easy",
    points: 10,
    description: "Evaluate integer N and determine parity. Output 'Even' if even, or 'Odd' if odd. Must correctly handle zero and negative numbers.",
    constraints: [
      "-10^9 <= N <= 10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "A single line containing an integer N.",
    outputFormat: 'Print "Even" if N is even, otherwise print "Odd".',
    sampleTestCases: [
      {
        id: "q1-s1",
        input: "4",
        expectedOutput: "Even",
        isHidden: false,
        explanation: "4 is divisible by 2 with remainder 0, so 4 is Even.",
      },
      {
        id: "q1-s2",
        input: "7",
        expectedOutput: "Odd",
        isHidden: false,
        explanation: "7 is not divisible by 2, so 7 is Odd.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q1-h1",
        input: "0",
        expectedOutput: "Even",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q1-h2",
        input: "-15",
        expectedOutput: "Odd",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q1-h3",
        input: "-4",
        expectedOutput: "Even",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q1-h4",
        input: "1000000000",
        expectedOutput: "Even",
        isHidden: true,
        weight: 25,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 2,
    errorLines: {
      cpp: "8, 12",
      java: "7, 10"
},
    errorChecklist: [
      "Defect 1: Negative odd numbers (-15 % 2 == -1) fail (n % 2 == 1) condition",
      "Defect 2: String casing mismatch (outputs lowercase 'even' instead of 'Even')"
    ],
    starterCode: {
      cpp: `#include <iostream>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (cin >> n) {
        if (n % 2 == 1) {
            cout << "Odd" << "\n";
        } else {
            cout << "even" << "\n";
        }
    }
    return 0;
}
`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int n = sc.nextInt();
            if (n % 2 == 1) {
                System.out.println("Odd");
            } else {
                System.out.println("even");
            }
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    long long n;
    if (cin >> n) {
        if (n % 2 != 0) {
            cout << "Odd" << "\n";
        } else {
            cout << "Even" << "\n";
        }
    }
    return 0;
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long n = sc.nextLong();
            if (n % 2 != 0) {
                System.out.println("Odd");
            } else {
                System.out.println("Even");
            }
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000010,
    updatedAt: 1700000000010,
  },

  // 2. Sum of two numbers
  {
    id: "q-102-sum-two-numbers",
    title: "Sum of Two Numbers",
    roundId: "round-1",
    roundName: "Round 1",
    difficulty: "Easy",
    points: 10,
    description: "Read two space-separated integers A and B. Compute and print their exact sum A + B. Handles negative integers and 64-bit integer values without overflow.",
    constraints: [
      "-2*10^9 <= A, B <= 2*10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "A single line containing two space-separated integers A and B.",
    outputFormat: "Print a single integer representing the sum A + B.",
    sampleTestCases: [
      {
        id: "q2-s1",
        input: "12 8",
        expectedOutput: "20",
        isHidden: false,
        explanation: "12 + 8 = 20.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q2-h1",
        input: "-5 14",
        expectedOutput: "9",
        isHidden: true,
        weight: 33,
      },
      {
        id: "q2-h2",
        input: "0 -25",
        expectedOutput: "-25",
        isHidden: true,
        weight: 33,
      },
      {
        id: "q2-h3",
        input: "1000000000 2000000000",
        expectedOutput: "3000000000",
        isHidden: true,
        weight: 34,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 2,
    errorLines: {
      cpp: "6, 8",
      java: "5|6, 8"
},
    errorChecklist: [
      "Defect 1: 32-bit int overflows when computing large sums exceeding 2*10^9",
      "Defect 2: Operator is subtraction (a - b) instead of addition (a + b)"
    ],
    starterCode: {
      cpp: `#include <iostream>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int a, b;
    if (cin >> a >> b) {
        int sum = a - b;
        cout << sum << "\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int a = sc.nextInt();
            int b = sc.nextInt();
            int sum = a - b;
            System.out.println(sum);
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    long long a, b;
    if (cin >> a >> b) {
        cout << (a + b) << "\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long a = sc.nextLong();
            long b = sc.nextLong();
            System.out.println(a + b);
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000020,
    updatedAt: 1700000000020,
  },

  // 3. Find the largest among three numbers
  {
    id: "q-103-largest-three-numbers",
    title: "Largest Among Three Numbers",
    roundId: "round-1",
    roundName: "Round 1",
    difficulty: "Easy",
    points: 10,
    description: "Given three space-separated integers A, B, and C, output the largest integer among the three values. Must accurately handle negative numbers and identical values.",
    constraints: [
      "-10^9 <= A, B, C <= 10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "A single line containing three space-separated integers A, B, and C.",
    outputFormat: "Print the largest integer among A, B, and C.",
    sampleTestCases: [
      {
        id: "q3-s1",
        input: "15 42 27",
        expectedOutput: "42",
        isHidden: false,
        explanation: "Among 15, 42, and 27, 42 is the greatest.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q3-h1",
        input: "-10 -3 -25",
        expectedOutput: "-3",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q3-h2",
        input: "100 100 50",
        expectedOutput: "100",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q3-h3",
        input: "99 99 99",
        expectedOutput: "99",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q3-h4",
        input: "0 -1 1",
        expectedOutput: "1",
        isHidden: true,
        weight: 25,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 2,
    errorLines: {
      cpp: "8, 11",
      java: "9, 12"
},
    errorChecklist: [
      "Defect 1: Initializing max to 0 fails when all numbers are negative (e.g. -10, -3, -25)",
      "Defect 2: Comparing c against a instead of comparing c against current maxVal"
    ],
    starterCode: {
      cpp: `#include <iostream>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    long long a, b, c;
    if (cin >> a >> b >> c) {
        long long maxVal = 0;
        if (a > maxVal) maxVal = a;
        if (b > maxVal) maxVal = b;
        if (c > a) maxVal = c;
        cout << maxVal << "\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long a = sc.nextLong();
            long b = sc.nextLong();
            long c = sc.nextLong();
            long maxVal = 0;
            if (a > maxVal) maxVal = a;
            if (b > maxVal) maxVal = b;
            if (c > a) maxVal = c;
            System.out.println(maxVal);
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>
#include <algorithm>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    long long a, b, c;
    if (cin >> a >> b >> c) {
        long long largest = max(a, max(b, c));
        cout << largest << "\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long a = sc.nextLong();
            long b = sc.nextLong();
            long c = sc.nextLong();
            long largest = Math.max(a, Math.max(b, c));
            System.out.println(largest);
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000030,
    updatedAt: 1700000000030,
  },

  // =========================================================================
  // LEVEL 2 – MEDIUM (ROUND 2)
  // =========================================================================

  // 4. Reverse a number
  {
    id: "q-201-reverse-number",
    title: "Reverse a Number",
    roundId: "round-2",
    roundName: "Round 2",
    difficulty: "Medium",
    points: 20,
    description: "Invert the decimal digits of integer N so least significant becomes most significant. If negative, preserve the minus sign in front (e.g. -987 becomes -789). Trailing zeros should not appear in reversed output (e.g. 1500 becomes 51).",
    constraints: [
      "-10^9 <= N <= 10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "A single line containing an integer N.",
    outputFormat: "Print the reversed integer.",
    sampleTestCases: [
      {
        id: "q4-s1",
        input: "1234",
        expectedOutput: "4321",
        isHidden: false,
        explanation: "Reversing the digits of 1234 results in 4321.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q4-h1",
        input: "1500",
        expectedOutput: "51",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q4-h2",
        input: "-987",
        expectedOutput: "-789",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q4-h3",
        input: "7",
        expectedOutput: "7",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q4-h4",
        input: "0",
        expectedOutput: "0",
        isHidden: true,
        weight: 25,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 2,
    errorLines: {
      cpp: "8|9, 10",
      java: "6|7, 8"
},
    errorChecklist: [
      "Defect 1: Loop condition (n > 1) terminates early and misses the final digit when n becomes 1",
      "Defect 2: Negative numbers are not handled, losing the negative sign or producing negative modulo digits"
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <cmath>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (cin >> n) {
        long long rev = 0;
        while (n > 1) {
            rev = rev * 10 + (n % 10);
            n /= 10;
        }
        cout << rev << "\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long n = sc.nextLong();
            long rev = 0;
            while (n > 1) {
                rev = rev * 10 + (n % 10);
                n /= 10;
            }
            System.out.println(rev);
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>
#include <cmath>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    long long n;
    if (!(cin >> n)) return 0;

    if (n == 0) {
        cout << 0 << "\n";
        return 0;
    }

    bool isNegative = n < 0;
    n = abs(n);

    long long rev = 0;
    while (n > 0) {
        rev = rev * 10 + (n % 10);
        n /= 10;
    }

    if (isNegative) {
        cout << "-";
    }
    cout << rev << "\n";
    return 0;
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long n = sc.nextLong();
            if (n == 0) {
                System.out.println(0);
                return;
            }
            boolean isNegative = n < 0;
            n = Math.abs(n);
            long rev = 0;
            while (n > 0) {
                rev = rev * 10 + (n % 10);
                n /= 10;
            }
            if (isNegative) {
                System.out.print("-");
            }
            System.out.println(rev);
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000040,
    updatedAt: 1700000000040,
  },

  // 5. Check whether a number is Palindrome or not
  {
    id: "q-202-palindrome-number",
    title: "Palindrome Number Check",
    roundId: "round-2",
    roundName: "Round 2",
    difficulty: "Medium",
    points: 20,
    description: "Determine whether integer N reads identical forward and backward. Negative numbers are never palindromes. Print 'YES' if N is a palindrome, otherwise print 'NO'.",
    constraints: [
      "-10^9 <= N <= 10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "A single line containing an integer N.",
    outputFormat: 'Print "YES" if N is a palindrome, otherwise print "NO".',
    sampleTestCases: [
      {
        id: "q5-s1",
        input: "1221",
        expectedOutput: "YES",
        isHidden: false,
        explanation: "1221 reversed is 1221, so it is a palindrome.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q5-h1",
        input: "-121",
        expectedOutput: "NO",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q5-h2",
        input: "1234",
        expectedOutput: "NO",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q5-h3",
        input: "808",
        expectedOutput: "YES",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q5-h4",
        input: "0",
        expectedOutput: "YES",
        isHidden: true,
        weight: 25,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 2,
    errorLines: {
      cpp: "13, 14|16",
      java: "12, 13|15"
},
    errorChecklist: [
      "Defect 1: Destroys original n in the loop, comparing 0 == rev at the end instead of original == rev",
      "Defect 2: String casing mismatch (outputs lowercase 'Yes' / 'No' instead of required 'YES' / 'NO')"
    ],
    starterCode: {
      cpp: `#include <iostream>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (cin >> n) {
        long long rev = 0;
        while (n > 0) {
            rev = rev * 10 + (n % 10);
            n /= 10;
        }
        if (n == rev) {
            cout << "Yes" << "\n";
        } else {
            cout << "No" << "\n";
        }
    }
    return 0;
}
`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long n = sc.nextLong();
            long rev = 0;
            while (n > 0) {
                rev = rev * 10 + (n % 10);
                n /= 10;
            }
            if (n == rev) {
                System.out.println("Yes");
            } else {
                System.out.println("No");
            }
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    long long n;
    if (!(cin >> n)) return 0;

    if (n < 0) {
        cout << "NO\n";
        return 0;
    }

    long long original = n;
    long long rev = 0;
    while (n > 0) {
        rev = rev * 10 + (n % 10);
        n /= 10;
    }

    if (original == rev) {
        cout << "YES\n";
    } else {
        cout << "NO\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long n = sc.nextLong();
            if (n < 0) {
                System.out.println("NO");
                return;
            }
            long original = n;
            long rev = 0;
            while (n > 0) {
                rev = rev * 10 + (n % 10);
                n /= 10;
            }
            if (original == rev) {
                System.out.println("YES");
            } else {
                System.out.println("NO");
            }
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000050,
    updatedAt: 1700000000050,
  },

  // 6. Count vowels in a given string
  {
    id: "q-203-count-vowels",
    title: "Count Vowels in a String",
    roundId: "round-2",
    roundName: "Round 2",
    difficulty: "Medium",
    points: 20,
    description: "Read a string of text S. Compute and output the total count of English vowels ('a', 'e', 'i', 'o', 'u' and uppercase 'A', 'E', 'I', 'O', 'U').",
    constraints: [
      "1 <= length(S) <= 10^5",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "A single line of text containing string S.",
    outputFormat: "Print a single integer representing total vowel count.",
    sampleTestCases: [
      {
        id: "q6-s1",
        input: "Debugging Championship 2026",
        expectedOutput: "6",
        isHidden: false,
        explanation: "Vowels are e, u, i, a, i, o which equals 6.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q6-h1",
        input: "AEIOU aeiou",
        expectedOutput: "10",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q6-h2",
        input: "rhythm fly by",
        expectedOutput: "0",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q6-h3",
        input: "Hello World!",
        expectedOutput: "3",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q6-h4",
        input: "ONE DAY INTRACODATHON",
        expectedOutput: "8",
        isHidden: true,
        weight: 25,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 2,
    errorLines: {
      cpp: "11, 13",
      java: "8, 10"
},
    errorChecklist: [
      "Defect 1: Off-by-one loop boundary (i < s.length() - 1) skips inspecting the last character",
      "Defect 2: Only checks lowercase vowels, missing all uppercase vowels ('A', 'E', 'I', 'O', 'U')"
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <string>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    string s;
    if (getline(cin, s)) {
        int count = 0;
        for (size_t i = 0; i < s.length() - 1; i++) {
            char c = s[i];
            if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {
                count++;
            }
        }
        cout << count << "\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            String s = sc.nextLine();
            int count = 0;
            for (int i = 0; i < s.length() - 1; i++) {
                char c = s.charAt(i);
                if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {
                    count++;
                }
            }
            System.out.println(count);
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>
#include <string>
#include <cctype>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    string s;
    if (getline(cin, s)) {
        int count = 0;
        for (char ch : s) {
            char c = tolower(static_cast<unsigned char>(ch));
            if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {
                count++;
            }
        }
        cout << count << "\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            String s = sc.nextLine();
            int count = 0;
            for (int i = 0; i < s.length(); i++) {
                char c = Character.toLowerCase(s.charAt(i));
                if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {
                    count++;
                }
            }
            System.out.println(count);
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000060,
    updatedAt: 1700000000060,
  },

  // =========================================================================
  // LEVEL 3 – HARD (ROUND 3)
  // =========================================================================

  // 7. Check whether a number is Prime or not
  {
    id: "q-301-prime-number",
    title: "Check Prime Number",
    roundId: "round-3",
    roundName: "Round 3",
    difficulty: "Hard",
    points: 30,
    description: "Determine whether integer N is a prime number. Numbers <= 1 are not prime. Print 'Prime' if N is prime, otherwise print 'Not Prime'. Must run in O(sqrt(N)) time.",
    constraints: [
      "-10^9 <= N <= 10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "A single line containing an integer N.",
    outputFormat: 'Print "Prime" if N is prime, otherwise print "Not Prime".',
    sampleTestCases: [
      {
        id: "q7-s1",
        input: "29",
        expectedOutput: "Prime",
        isHidden: false,
        explanation: "29 has no divisors other than 1 and 29.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q7-h1",
        input: "1",
        expectedOutput: "Not Prime",
        isHidden: true,
        weight: 20,
      },
      {
        id: "q7-h2",
        input: "2",
        expectedOutput: "Prime",
        isHidden: true,
        weight: 20,
      },
      {
        id: "q7-h3",
        input: "0",
        expectedOutput: "Not Prime",
        isHidden: true,
        weight: 20,
      },
      {
        id: "q7-h4",
        input: "-7",
        expectedOutput: "Not Prime",
        isHidden: true,
        weight: 20,
      },
      {
        id: "q7-h5",
        input: "999999937",
        expectedOutput: "Prime",
        isHidden: true,
        weight: 20,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 3,
    errorLines: {
      cpp: "8|9, 16",
      java: "7|8, 15"
},
    errorChecklist: [
      "Defect 1: Divisor loop starts at i = 1, so (n % 1 == 0) always triggers and wrongly marks every number as Not Prime",
      "Defect 2: Does not check for non-positive numbers or 1 (values <= 1 are not prime)",
      "Defect 3: Lowercase 'prime' string casing violates capitalized 'Prime' requirement"
    ],
    starterCode: {
      cpp: `#include <iostream>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    long long n;
    if (cin >> n) {
        bool isPrime = true;
        for (long long i = 1; i * i <= n; i++) {
            if (n % i == 0) {
                isPrime = false;
                break;
            }
        }
        if (isPrime) {
            cout << "prime" << "\n";
        } else {
            cout << "Not Prime" << "\n";
        }
    }
    return 0;
}
`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long n = sc.nextLong();
            boolean isPrime = true;
            for (long i = 1; i * i <= n; i++) {
                if (n % i == 0) {
                    isPrime = false;
                    break;
                }
            }
            if (isPrime) {
                System.out.println("prime");
            } else {
                System.out.println("Not Prime");
            }
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    long long n;
    if (!(cin >> n)) return 0;

    if (n <= 1) {
        cout << "Not Prime\n";
        return 0;
    }
    if (n <= 3) {
        cout << "Prime\n";
        return 0;
    }
    if (n % 2 == 0 || n % 3 == 0) {
        cout << "Not Prime\n";
        return 0;
    }

    bool prime = true;
    for (long long i = 5; i * i <= n; i += 6) {
        if (n % i == 0 || n % (i + 2) == 0) {
            prime = false;
            break;
        }
    }

    if (prime) {
        cout << "Prime\n";
    } else {
        cout << "Not Prime\n";
    }
    return 0;
}
`,
      java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long n = sc.nextLong();
            if (n <= 1) {
                System.out.println("Not Prime");
                return;
            }
            if (n <= 3) {
                System.out.println("Prime");
                return;
            }
            if (n % 2 == 0 || n % 3 == 0) {
                System.out.println("Not Prime");
                return;
            }

            boolean prime = true;
            for (long i = 5; i * i <= n; i += 6) {
                if (n % i == 0 || n % (i + 2) == 0) {
                    prime = false;
                    break;
                }
            }

            if (prime) {
                System.out.println("Prime");
            } else {
                System.out.println("Not Prime");
            }
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000070,
    updatedAt: 1700000000070,
  },

  // 8. Remove duplicate elements from array
  {
    id: "q-302-remove-duplicates",
    title: "Remove Duplicate Elements from Array",
    roundId: "round-3",
    roundName: "Round 3",
    difficulty: "Hard",
    points: 30,
    description: "Given N integers, remove all duplicate occurrences while preserving their original order of appearance. Print the resulting unique integers on a single line separated by single spaces.",
    constraints: [
      "1 <= N <= 10^5",
      "-10^9 <= arr[i] <= 10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "The first line contains an integer N. The second line contains N space-separated integers.",
    outputFormat: "Print the unique elements in their original order, separated by a space.",
    sampleTestCases: [
      {
        id: "q8-s1",
        input: "6\n4 5 4 2 5 1",
        expectedOutput: "4 5 2 1",
        isHidden: false,
        explanation: "First occurrences are 4, 5, 2, 1 in that exact order.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q8-h1",
        input: "5\n1 1 1 1 1",
        expectedOutput: "1",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q8-h2",
        input: "4\n-1 2 -1 3",
        expectedOutput: "-1 2 3",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q8-h3",
        input: "1\n42",
        expectedOutput: "42",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q8-h4",
        input: "7\n10 20 30 10 20 40 50",
        expectedOutput: "10 20 30 40 50",
        isHidden: true,
        weight: 25,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 2,
    errorLines: {
      cpp: "15, 22",
      java: "12, 19"
},
    errorChecklist: [
      "Defect 1: Inverted set condition inserts duplicates instead of filtering them out",
      "Defect 2: Prints each element on a newline instead of space-separated on a single line"
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <unordered_set>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (cin >> n) {
        vector<int> arr(n);
        for (int i = 0; i < n; i++) cin >> arr[i];
        vector<int> uniqueArr;
        unordered_set<int> seen;
        for (int x : arr) {
            if (seen.count(x)) {
                uniqueArr.push_back(x);
            } else {
                seen.insert(x);
            }
        }
        for (size_t i = 0; i < uniqueArr.size(); i++) {
            cout << uniqueArr[i] << "\n";
        }
    }
    return 0;
}
`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int n = sc.nextInt();
            int[] arr = new int[n];
            for (int i = 0; i < n; i++) arr[i] = sc.nextInt();
            Set<Integer> seen = new HashSet<>();
            List<Integer> result = new ArrayList<>();
            for (int x : arr) {
                if (seen.contains(x)) {
                    result.add(x);
                } else {
                    seen.add(x);
                }
            }
            for (int x : result) {
                System.out.println(x);
            }
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>
#include <vector>
#include <unordered_set>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;

    unordered_set<long long> seen;
    bool first = true;
    for (int i = 0; i < n; i++) {
        long long val;
        cin >> val;
        if (seen.find(val) == seen.end()) {
            seen.insert(val);
            if (!first) cout << " ";
            cout << val;
            first = false;
        }
    }
    cout << "\n";
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int n = sc.nextInt();
            Set<Long> seen = new LinkedHashSet<>();
            for (int i = 0; i < n; i++) {
                seen.add(sc.nextLong());
            }

            StringBuilder sb = new StringBuilder();
            boolean first = true;
            for (Long val : seen) {
                if (!first) sb.append(" ");
                sb.append(val);
                first = false;
            }
            System.out.println(sb.toString());
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000080,
    updatedAt: 1700000000080,
  },

  // 9. Find second largest number in array
  {
    id: "q-303-second-largest",
    title: "Find Second Largest Number in Array",
    roundId: "round-3",
    roundName: "Round 3",
    difficulty: "Hard",
    points: 30,
    description: "Given an array of N integers, find and print the second largest distinct value. If no distinct second largest exists (i.e. all elements are identical), print 'None'.",
    constraints: [
      "2 <= N <= 10^5",
      "-10^9 <= arr[i] <= 10^9",
      "Time Limit: 2.0 seconds",
      "Memory Limit: 256 MB",
    ],
    inputFormat: "The first line contains an integer N. The second line contains N space-separated integers.",
    outputFormat: "Print the second largest distinct integer, or 'None'.",
    sampleTestCases: [
      {
        id: "q9-s1",
        input: "5\n12 35 1 10 34",
        expectedOutput: "34",
        isHidden: false,
        explanation: "The largest is 35; the second largest distinct is 34.",
      },
    ],
    hiddenTestCases: [
      {
        id: "q9-h1",
        input: "4\n10 10 10 10",
        expectedOutput: "None",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q9-h2",
        input: "3\n-5 -1 -10",
        expectedOutput: "-5",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q9-h3",
        input: "2\n100 50",
        expectedOutput: "50",
        isHidden: true,
        weight: 25,
      },
      {
        id: "q9-h4",
        input: "5\n7 7 5 3 7",
        expectedOutput: "5",
        isHidden: true,
        weight: 25,
      },
    ],
    timeLimitSec: 2,
    memoryLimitMb: 256,
    supportedLanguages: ["cpp", "java"],
    totalErrors: 3,
    errorLines: {
      cpp: "11|12, 17",
      java: "9|10, 15"
},
    errorChecklist: [
      "Defect 1: Initializing first and second to 0 fails for negative arrays (e.g. -5, -1, -10 outputs 0 instead of -5)",
      "Defect 2: Does not print 'None' when all elements in the array are identical",
      "Defect 3: Duplicate max elements (e.g. 10 10 5) improperly overwrite second largest with 10 instead of 5"
    ],
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int n;
    if (cin >> n) {
        vector<long long> arr(n);
        for (int i = 0; i < n; i++) cin >> arr[i];
        long long first = 0;
        long long second = 0;
        for (long long x : arr) {
            if (x > first) {
                second = first;
                first = x;
            } else if (x > second) {
                second = x;
            }
        }
        cout << second << "\n";
    }
    return 0;
}
`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int n = sc.nextInt();
            long[] arr = new long[n];
            for (int i = 0; i < n; i++) arr[i] = sc.nextLong();
            long first = 0;
            long second = 0;
            for (long x : arr) {
                if (x > first) {
                    second = first;
                    first = x;
                } else if (x > second) {
                    second = x;
                }
            }
            System.out.println(second);
        }
        sc.close();
    }
}
`,
    },
    correctCode: {
      cpp: `#include <iostream>
#include <vector>
#include <climits>

using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;

    long long first = LLONG_MIN;
    long long second = LLONG_MIN;

    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (x > first) {
            second = first;
            first = x;
        } else if (x < first && x > second) {
            second = x;
        }
    }

    if (second == LLONG_MIN) {
        cout << "None\n";
    } else {
        cout << second << "\n";
    }
    return 0;
}
`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            int n = sc.nextInt();
            long first = Long.MIN_VALUE;
            long second = Long.MIN_VALUE;

            for (int i = 0; i < n; i++) {
                long x = sc.nextLong();
                if (x > first) {
                    second = first;
                    first = x;
                } else if (x < first && x > second) {
                    second = x;
                }
            }

            if (second == Long.MIN_VALUE) {
                System.out.println("None");
            } else {
                System.out.println(second);
            }
        }
        sc.close();
    }
}
`,
    },
    published: true,
    createdAt: 1700000000090,
    updatedAt: 1700000000090,
  },
];

export const DEFAULT_QUESTION = DEFAULT_QUESTIONS[0];
