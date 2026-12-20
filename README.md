# ฝึกอังกฤษ Oxford 3000 (เวอร์ชันเว็บ + ล็อกอินด้วย Google)

แอปเป็นไฟล์ static ทั้งหมด วางบน GitHub Pages ได้เลย ระบบล็อกอินและบันทึกความคืบหน้าใช้ Firebase (ฟรี)

## ตั้งค่า Firebase (ทำครั้งเดียว)
1. เข้า https://console.firebase.google.com → **Create a project** → ตั้งชื่อ (ปิด Google Analytics ได้)
2. เมนู **Build → Authentication → Get started** → แท็บ **Sign-in method** → เลือก **Google** → เปิด **Enable** → เลือกอีเมลซัพพอร์ต → **Save**
3. ยังอยู่ที่ Authentication → แท็บ **Settings → Authorized domains → Add domain** → ใส่ `ชื่อผู้ใช้github.github.io`
4. เมนู **Build → Firestore Database → Create database** → เลือก location (เช่น `asia-southeast1`) → **Start in production mode**
5. ใน Firestore แท็บ **Rules** → ลบของเดิม วางเนื้อหาไฟล์ `firestore.rules` → **Publish**
6. ไอคอนเฟือง ⚙️ → **Project settings** → เลื่อนลง **Your apps** → กดไอคอน `</>` → ตั้งชื่อ → **Register app** → คัดลอกก้อน `firebaseConfig`
7. เปิดไฟล์ `firebase-config.js` แล้วแทน `window.FB_CONFIG = null;` ด้วย `window.FB_CONFIG = { ...ค่าที่คัดลอกมา... };`

## เปิดเว็บด้วย GitHub Pages
Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` / `(root)` → **Save**
รอ 1–2 นาที เว็บจะอยู่ที่ `https://ชื่อผู้ใช้.github.io/ชื่อrepo/`

## หมายเหตุ
- ข้อมูลของแต่ละคนอยู่ที่ `data/users/{uid}/...` คนอื่นอ่าน/แก้ไม่ได้ (ดู `firestore.rules`)
- ไม่ล็อกอินก็ใช้ได้ ความคืบหน้าจะเก็บในเบราว์เซอร์เครื่องนั้น
- ฟีเจอร์ AI ตรวจคำตอบเขียนในนิทาน ใช้ได้เฉพาะเวอร์ชันใน claude.ai
- `fb.js` คือ Firebase SDK (auth + firestore/lite) ที่ bundle ไว้แล้ว
