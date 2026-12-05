# পল্টন’স একাডেমি

HTML + JavaScript সাইট, ডেটাবেস ও লগইন Supabase-এ।

## চালু করার ধাপ
1. Supabase → SQL Editor-এ `update-3.sql` পুরোটা পেস্ট করে **Run** দিন (`update-1.sql`, `update-2.sql` আগে চালানো থাকতে হবে)।
   তারপর `update-4.sql` চালান (হোমপেজের ক্যালেন্ডার)।
2. অ্যাডমিন বানাতে: সাইটে একটি অ্যাকাউন্ট খুলুন, তারপর SQL Editor-এ চালান
   `update public.profiles set role = 'admin' where email = 'apnar-email@gmail.com';`
3. Supabase → Authentication → URL Configuration-এ **Site URL** ও **Redirect URLs**-এ সাইটের ঠিকানা দিন (যেমন `https://your-site.com/**`)। Google লগইন ও পাসওয়ার্ড রিসেটের জন্য লাগবে।
4. অ্যাডমিন প্যানেল (`/admin/`) → সেটিংস থেকে bKash নম্বর, ফোন, WhatsApp দিন।

## পরীক্ষা তৈরি
অ্যাডমিন → পরীক্ষা → নতুন পরীক্ষা → প্রশ্ন পেস্ট করুন:

```
১. বাংলাদেশের রাজধানী কোনটি?
ক) ঢাকা  খ) খুলনা
গ) রাজশাহী  ঘ) সিলেট
উত্তর: ক
ব্যাখ্যা: ঢাকা বাংলাদেশের রাজধানী।
```

## স্যারের ছবি
`sir.jpg` নামে ছবি রিপোর মূল ফোল্ডারে আপলোড করুন, অথবা অ্যাডমিন → সেটিংসে ছবির লিংক দিন।
