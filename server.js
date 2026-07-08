// ============================================================
//  YETI MECX - Backend (Node.js + Express + SQLite)
//  Chay:  npm install  &&  npm start
//  Mo trinh duyet: http://localhost:3000
// ============================================================
const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'data.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------- 1. TAO BANG (chi chay lan dau) ----------
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    email       TEXT PRIMARY KEY,
    password    TEXT NOT NULL,
    fullName    TEXT DEFAULT '',
    phone       TEXT DEFAULT '',
    department  TEXT DEFAULT '',
    avatarUrl   TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS employees (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL,
    dept  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meetings (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    title          TEXT NOT NULL,
    date           TEXT NOT NULL,
    startHour      REAL NOT NULL,
    duration       REAL NOT NULL,
    room           TEXT NOT NULL,
    color          TEXT DEFAULT 'event-blue',
    descr          TEXT DEFAULT '',          -- 'desc' la tu khoa SQL -> luu la 'descr'
    status         TEXT DEFAULT 'Sắp tới',
    organizerIsMe  INTEGER DEFAULT 0,        -- boolean 0/1
    organizer      TEXT DEFAULT '',
    cancelReason   TEXT DEFAULT '',
    rejectReason   TEXT DEFAULT '',
    rejectedBy     TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS participants (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    meeting_id INTEGER NOT NULL,
    name       TEXT NOT NULL,
    status     TEXT DEFAULT 'Chờ xác nhận',
    FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
  );
`);

// ---------- 2. SEED DU LIEU MAU (chi khi bang rong) ----------
const seedUsers = db.prepare('SELECT COUNT(*) c FROM users').get().c === 0;
if (seedUsers) {
  db.prepare('INSERT INTO users (email, password, fullName) VALUES (?, ?, ?)')
    .run('admin@gmail.com', '123', 'Nguyễn Văn A');
}

const seedEmp = db.prepare('SELECT COUNT(*) c FROM employees').get().c === 0;
if (seedEmp) {
  const insEmp = db.prepare('INSERT INTO employees (name, dept) VALUES (?, ?)');
  [
    ['Trần Thị Bích', 'Phòng Marketing'],
    ['Lê Văn Cường', 'Phòng Công Nghệ'],
    ['Phạm Thùy Dung', 'Phòng Nhân Sự'],
    ['Hoàng Minh Em', 'Phòng Kế Toán'],
    ['Vũ Quốc Huy', 'Phòng Công Nghệ'],
    ['Ngô Thanh Lan', 'Phòng Marketing'],
    ['Đỗ Hải Nam', 'Phòng Công Nghệ'],
    ['Bùi Kim Oanh', 'Phòng Nhân Sự'],
  ].forEach(r => insEmp.run(r[0], r[1]));
}

const seedMeet = db.prepare('SELECT COUNT(*) c FROM meetings').get().c === 0;
if (seedMeet) {
  const insMeet = db.prepare(`INSERT INTO meetings
    (title, date, startHour, duration, room, color, descr, status, organizerIsMe, organizer)
    VALUES (@title, @date, @startHour, @duration, @room, @color, @descr, @status, @organizerIsMe, @organizer)`);
  const insPart = db.prepare('INSERT INTO participants (meeting_id, name, status) VALUES (?, ?, ?)');

  const seedTx = db.transaction((list) => {
    for (const m of list) {
      const info = insMeet.run({
        title: m.title, date: m.date, startHour: m.startHour, duration: m.duration,
        room: m.room, color: m.color, descr: m.desc, status: m.status,
        organizerIsMe: m.organizerIsMe ? 1 : 0, organizer: m.organizer || '',
      });
      for (const p of (m.participants || [])) insPart.run(info.lastInsertRowid, p.name, p.status);
    }
  });

  seedTx([
    { title: 'Họp Sprint Planning', date: '2026-07-06', startHour: 9, duration: 1, room: 'Phòng A (20 chỗ, có máy chiếu, camera, micro)', color: 'event-blue', desc: 'Lập kế hoạch công việc cho Sprint mới: phân chia Task, ước lượng thời gian và xác nhận mục tiêu Sprint.', status: 'Đã Kết Thúc', organizerIsMe: true, participants: [
      { name: 'Trần Thị Bích', status: 'Đã xác nhận' }, { name: 'Lê Văn Cường', status: 'Đã xác nhận' }, { name: 'Vũ Quốc Huy', status: 'Đã xác nhận' } ] },
    { title: 'Review thiết kế UI', date: '2026-07-07', startHour: 14, duration: 1, room: 'Phòng B (10 chỗ, có tivi, micro)', color: 'event-green', desc: 'Đánh giá lại giao diện các trang chủ và trải nghiệm luồng đăng ký người dùng.', status: 'Đã Kết Thúc', organizerIsMe: true, participants: [
      { name: 'Phạm Thùy Dung', status: 'Đã xác nhận' }, { name: 'Ngô Thanh Lan', status: 'Từ chối' } ] },
    { title: 'Họp khách hàng XYZ', date: '2026-07-09', startHour: 10, duration: 1.5, room: 'Phòng C (50 chỗ, hội trường lớn)', color: 'event-orange', desc: 'Thảo luận hợp đồng dịch vụ đám mây và làm rõ các yêu cầu tính năng mở rộng.', status: 'Sắp tới', organizerIsMe: false, organizer: 'Ngô Thanh Lan', participants: [
      { name: 'Hoàng Minh Em', status: 'Đã xác nhận' }, { name: 'Đỗ Hải Nam', status: 'Chờ xác nhận' }, { name: 'Bùi Kim Oanh', status: 'Chờ xác nhận' } ] },
    { title: 'Họp nội bộ nhóm Dev', date: '2026-07-10', startHour: 15, duration: 1, room: 'Phòng B (10 chỗ, có tivi, micro)', color: 'event-purple', desc: 'Rà soát tiến độ Sprint 2, thống nhất danh sách chức năng chuyển sang tuần kiểm thử.', status: 'Sắp tới', organizerIsMe: true, participants: [
      { name: 'Lê Văn Cường', status: 'Chờ xác nhận' }, { name: 'Vũ Quốc Huy', status: 'Đã xác nhận' } ] },
    { title: 'Đào tạo quy trình bảo mật thông tin', date: '2026-07-08', startHour: 14, duration: 1, room: 'Phòng A (20 chỗ, có máy chiếu, camera, micro)', color: 'event-green', desc: 'Phổ biến quy định mới về bảo mật dữ liệu nội bộ và hướng dẫn sử dụng xác thực hai lớp.', status: 'Sắp tới', organizerIsMe: false, organizer: 'Phạm Thùy Dung', participants: [
      { name: 'Lê Văn Cường', status: 'Đã xác nhận' }, { name: 'Ngô Thanh Lan', status: 'Chờ xác nhận' }, { name: 'Bùi Kim Oanh', status: 'Đã xác nhận' } ] },
    { title: 'Họp phối hợp Marketing – Công nghệ', date: '2026-07-13', startHour: 9, duration: 1, room: 'Phòng B (10 chỗ, có tivi, micro)', color: 'event-orange', desc: 'Thống nhất kế hoạch chiến dịch ra mắt tính năng mới và yêu cầu hỗ trợ kỹ thuật từ phòng Công Nghệ.', status: 'Sắp tới', organizerIsMe: false, organizer: 'Trần Thị Bích', participants: [
      { name: 'Ngô Thanh Lan', status: 'Đã xác nhận' }, { name: 'Đỗ Hải Nam', status: 'Chờ xác nhận' } ] },
    { title: 'Tổng kết quý II', date: '2026-07-15', startHour: 10, duration: 2, room: 'Phòng C (50 chỗ, hội trường lớn)', color: 'event-purple', desc: 'Báo cáo kết quả kinh doanh quý II và định hướng mục tiêu quý III toàn công ty.', status: 'Sắp tới', organizerIsMe: false, organizer: 'Hoàng Minh Em', participants: [
      { name: 'Trần Thị Bích', status: 'Đã xác nhận' }, { name: 'Lê Văn Cường', status: 'Đã xác nhận' }, { name: 'Phạm Thùy Dung', status: 'Chờ xác nhận' }, { name: 'Vũ Quốc Huy', status: 'Chờ xác nhận' } ] },
  ]);
  console.log('  ✓ Đã seed dữ liệu mẫu (7 cuộc họp, 8 nhân viên, tài khoản admin).');
}

// ---------- 3. HELPERS ----------
const partStmt = db.prepare('SELECT name, status FROM participants WHERE meeting_id = ? ORDER BY id');

function meetingToJson(row) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    startHour: row.startHour,
    duration: row.duration,
    room: row.room,
    color: row.color,
    desc: row.descr,                        // map descr (DB) -> desc (frontend)
    status: row.status,
    organizerIsMe: !!row.organizerIsMe,
    organizer: row.organizer || undefined,
    cancelReason: row.cancelReason || undefined,
    rejectReason: row.rejectReason || undefined,
    rejectedBy: row.rejectedBy || undefined,
    participants: partStmt.all(row.id),
  };
}

// ---------- 4. EXPRESS ----------
const app = express();
app.use(express.json({ limit: '10mb' }));           // avatar base64 co the lon
app.use(express.static(path.join(__dirname, 'public')));

// --- AUTH ---
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!u || u.password !== password) {
    return res.status(401).json({ error: 'Sai Email hoặc Mật khẩu' });
  }
  res.json({ email: u.email, fullName: u.fullName, phone: u.phone, department: u.department, avatarUrl: u.avatarUrl });
});

app.post('/api/reset-password', (req, res) => {
  const { email, newPassword } = req.body;
  const u = db.prepare('SELECT email FROM users WHERE email = ?').get(email);
  if (!u) return res.status(404).json({ error: 'Email không tồn tại' });
  db.prepare('UPDATE users SET password = ? WHERE email = ?').run(newPassword, email);
  res.json({ ok: true });
});

app.post('/api/change-password', (req, res) => {
  const { email, currentPassword, newPassword } = req.body;
  const u = db.prepare('SELECT password FROM users WHERE email = ?').get(email);
  if (!u) return res.status(404).json({ error: 'Người dùng không tồn tại' });
  if (u.password !== currentPassword) return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng' });
  db.prepare('UPDATE users SET password = ? WHERE email = ?').run(newPassword, email);
  res.json({ ok: true });
});

// --- PROFILE ---
app.post('/api/profile', (req, res) => {
  const { email, fullName, phone, department, avatarUrl } = req.body;
  const u = db.prepare('SELECT email FROM users WHERE email = ?').get(email);
  if (!u) return res.status(404).json({ error: 'Người dùng không tồn tại' });
  db.prepare('UPDATE users SET fullName = ?, phone = ?, department = ?, avatarUrl = ? WHERE email = ?')
    .run(fullName || '', phone || '', department || '', avatarUrl || '', email);
  res.json({ ok: true });
});

// --- EMPLOYEES ---
app.get('/api/employees', (req, res) => {
  res.json(db.prepare('SELECT name, dept FROM employees ORDER BY id').all());
});

// --- MEETINGS ---
app.get('/api/meetings', (req, res) => {
  const rows = db.prepare('SELECT * FROM meetings ORDER BY date, startHour').all();
  res.json(rows.map(meetingToJson));
});

app.post('/api/meetings', (req, res) => {
  const m = req.body;
  const insMeet = db.prepare(`INSERT INTO meetings
    (title, date, startHour, duration, room, color, descr, status, organizerIsMe, organizer)
    VALUES (@title, @date, @startHour, @duration, @room, @color, @descr, @status, @organizerIsMe, @organizer)`);
  const insPart = db.prepare('INSERT INTO participants (meeting_id, name, status) VALUES (?, ?, ?)');

  const tx = db.transaction(() => {
    const info = insMeet.run({
      title: m.title, date: m.date, startHour: m.startHour, duration: m.duration,
      room: m.room, color: m.color || 'event-blue', descr: m.desc || '',
      status: m.status || 'Sắp tới', organizerIsMe: m.organizerIsMe ? 1 : 0, organizer: m.organizer || '',
    });
    for (const p of (m.participants || [])) insPart.run(info.lastInsertRowid, p.name, p.status || 'Chờ xác nhận');
    return info.lastInsertRowid;
  });

  const newId = tx();
  res.status(201).json(meetingToJson(db.prepare('SELECT * FROM meetings WHERE id = ?').get(newId)));
});

app.put('/api/meetings/:id', (req, res) => {
  const id = Number(req.params.id);
  const m = req.body;
  const exists = db.prepare('SELECT id FROM meetings WHERE id = ?').get(id);
  if (!exists) return res.status(404).json({ error: 'Không tìm thấy cuộc họp' });

  const tx = db.transaction(() => {
    db.prepare(`UPDATE meetings SET title=@title, date=@date, startHour=@startHour, duration=@duration,
      room=@room, color=@color, descr=@descr WHERE id=@id`).run({
        id, title: m.title, date: m.date, startHour: m.startHour, duration: m.duration,
        room: m.room, color: m.color, descr: m.desc || '',
      });
    // Thay toan bo danh sach nguoi tham gia
    db.prepare('DELETE FROM participants WHERE meeting_id = ?').run(id);
    const insPart = db.prepare('INSERT INTO participants (meeting_id, name, status) VALUES (?, ?, ?)');
    for (const p of (m.participants || [])) insPart.run(id, p.name, p.status || 'Chờ xác nhận');
  });
  tx();
  res.json(meetingToJson(db.prepare('SELECT * FROM meetings WHERE id = ?').get(id)));
});

app.patch('/api/meetings/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status, cancelReason, rejectReason, rejectedBy } = req.body;
  const exists = db.prepare('SELECT id FROM meetings WHERE id = ?').get(id);
  if (!exists) return res.status(404).json({ error: 'Không tìm thấy cuộc họp' });
  db.prepare(`UPDATE meetings SET status = ?, cancelReason = ?, rejectReason = ?, rejectedBy = ? WHERE id = ?`)
    .run(status, cancelReason || '', rejectReason || '', rejectedBy || '', id);
  res.json(meetingToJson(db.prepare('SELECT * FROM meetings WHERE id = ?').get(id)));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n  YETI MECX đang chạy:  http://localhost:${PORT}`);
  console.log(`  Tài khoản demo:       admin@gmail.com / 123\n`);
});
