# ওয়েবসাইট নিরাপত্তা (Polton Academy)

এটা Supabase + Vercel-এর স্ট্যাটিক সাইট, তাই আসল নিরাপত্তা **Supabase RLS** আর **অ্যাডমিন অ্যাকাউন্টের** উপর নির্ভর করে।

## কোডে যা করা আছে
- `vercel.json`: CSP, HSTS, X-Frame-Options (ক্লিকজ্যাকিং বন্ধ), nosniff, Referrer/Permissions-Policy; `/admin` সার্চ ইঞ্জিনে আসবে না, ক্যাশও হবে না; HTML/JS/CSS সবসময় নতুন ভার্সন যাচাই করে (পুরোনো পেজ দেখানো কমে)।
- সব ব্যবহারকারীর লেখা `esc()` দিয়ে এসক্যাপ করে HTML-এ বসে (XSS প্রতিরোধ)।
- কোর্সের ক্লাস/PDF এক্সেস সার্ভারে `has_access()` ও RLS দিয়ে ঠিক হয়; ব্রাউজারের কোড বদলে কেউ কোর্স খুলতে পারবে না। অ্যাডমিন কাজ `is_admin()` দিয়ে সার্ভারে যাচাই হয়।
- কোডে শুধু `publishable` key আছে (এটা প্রকাশ্য হওয়ার জন্যই বানানো)। `service_role`/`secret` key **কখনো** কোডে বা GitHub-এ রাখবেন না।

## আপনাকে নিজে যা করতে হবে (Supabase / GitHub / Vercel)
1. **অ্যাডমিন অ্যাকাউন্ট**: খুব শক্ত ও আলাদা পাসওয়ার্ড দিন (১৪+ অক্ষর), অন্য কোথাও ব্যবহার করা পাসওয়ার্ড নয়। Gmail/Supabase/GitHub/Vercel সবখানে **2-Step Verification** চালু করুন।
2. Supabase → Authentication → **Attack protection**: CAPTCHA (Cloudflare Turnstile) ও rate limit চালু করুন; Password strength "strong" ও leaked-password protection চালু করুন।
3. Supabase → Authentication → URL Configuration: Site URL ও Redirect URL শুধু আপনার নিজের ডোমেইন রাখুন।
4. Supabase → Database → **Advisors → Security Advisor** চালিয়ে যা সতর্কতা দেখায় ঠিক করুন; নতুন টেবিলে সবসময় RLS চালু রাখুন।
5. Supabase → Storage: আপলোডের বাকেটে শুধু অ্যাডমিন লিখতে পারে, এমন policy রাখুন (পাবলিক শুধু পড়া)।
6. GitHub: Settings → Security → **Branch protection** (main), **Secret scanning + Push protection**, Dependabot চালু করুন। রিপোতে কোনো পাসওয়ার্ড/secret key ফাইল রাখবেন না।
7. Vercel: Project → Settings → Security: **Attack Challenge Mode** (আক্রমণের সময়), Deployment Protection; কেউ ডোমেইন/DNS চুরি না করতে ডোমেইন রেজিস্ট্রারেও 2FA দিন।
8. নিয়মিত Supabase-এর **Backups** (Database → Backups) ও CSV এক্সপোর্ট রাখুন; কেউ হ্যাক করলেও ডেটা ফিরে পাবেন।
9. সন্দেহজনক লগইন দেখলে সাথে সাথে Supabase → Authentication → Users থেকে পাসওয়ার্ড রিসেট ও সেশন বাতিল করুন।
