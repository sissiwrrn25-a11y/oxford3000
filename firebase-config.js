/* วาง firebaseConfig จาก Firebase Console (Project settings → Your apps → Web app) ตรงนี้
   ค่านี้ไม่ใช่รหัสลับ ใส่ในหน้าเว็บได้ตามปกติ ความปลอดภัยมาจาก firestore.rules
   ถ้าเป็น null แอปยังใช้ได้ปกติ แค่ไม่มีปุ่มล็อกอิน */
window.FB_CONFIG = null;
/* ตัวอย่าง:
window.FB_CONFIG = {
  apiKey: "AIza...",
  authDomain: "oxford3000-xxxx.firebaseapp.com",
  projectId: "oxford3000-xxxx",
  storageBucket: "oxford3000-xxxx.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/
