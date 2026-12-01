/**
 * Test module trí nhớ – đặc biệt chống bịa.
 * Chạy: npx tsx tests/memory.test.ts
 * Cần: Ollama đang chạy + ollama pull nomic-embed-text
 */

import { MemoryService } from "../src/memory";
import { CharacterResponse } from "../src/memory/types";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(__dirname, "test-memory.db");

function makeResponse(overrides: Partial<CharacterResponse> = {}): CharacterResponse {
  return {
    speech: "Ừ, mình hiểu rồi.",
    emotion: "neutral",
    emotion_intensity: 5,
    ...overrides,
  };
}

async function run() {
  try {
    if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
  } catch {
    // ignore
  }

  const mem = new MemoryService(DB_PATH);

  console.log("=== TEST 1: Lưu tên + sở thích ===");
  await mem.afterTurn(
    "Chào bạn, mình tên là Minh An, mình thích đọc sách và nghe nhạc lo-fi.",
    makeResponse({
      speech: "Rất vui được gặp Minh An!",
      memory_note: "Người dùng tên Minh An, thích đọc sách và nhạc lo-fi.",
      emotion: "happy",
      emotion_intensity: 7,
    })
  );
  await mem.afterTurn(
    "Mình 24 tuổi, làm lập trình viên ở Hà Nội, không thích ăn cay, mê mèo.",
    makeResponse({
      memory_note: "24 tuổi, lập trình viên Hà Nội, không thích ăn cay, thích mèo.",
    })
  );

  const facts = mem.listFacts();
  console.log("Facts đã lưu:");
  facts.forEach((f) => console.log(`  [${f.importance}] ${f.text}`));

  const hasName = facts.some((f) => f.text.includes("Minh An") || f.text.toLowerCase().includes("tên"));
  const hasHobby = facts.some(
    (f) =>
      f.text.toLowerCase().includes("sách") ||
      f.text.toLowerCase().includes("lo-fi") ||
      f.text.toLowerCase().includes("mèo")
  );

  console.assert(hasName, "Phải nhớ tên");
  console.assert(hasHobby, "Phải nhớ sở thích");
  console.log(hasName ? "✅ Nhớ tên OK" : "❌ Không nhớ tên");
  console.log(hasHobby ? "✅ Nhớ sở thích OK" : "❌ Không nhớ sở thích");

  console.log("\n=== TEST 2: Chat thêm nhiều tin (mô phỏng 50+) ===");
  for (let i = 0; i < 52; i++) {
    await mem.afterTurn(
      `Tin nhắn số ${i + 1}: hôm nay trời đẹp`,
      makeResponse({ speech: `Mình nghe rồi nhé! (${i + 1})` })
    );
  }
  console.log("Số lượt:", mem.getStats().numTurns);

  console.log("\n=== TEST 3: Hỏi lại tên → phải nhớ ===");
  const ctx1 = await mem.getContextForPrompt("Bạn còn nhớ tên mình không?");
  console.log("Relevant facts:", ctx1.longTermFacts.map((f) => `${f.text} (score=${f.score})`));
  const nameRetrieved = ctx1.longTermFacts.some(
    (f) => f.text.includes("Minh An") || f.text.toLowerCase().includes("tên")
  );
  console.assert(nameRetrieved, "Phải retrieve được tên");
  console.log(nameRetrieved ? "✅ Retrieve tên OK" : "❌ Không retrieve được tên");

  console.log("\n=== TEST 4: Chống bịa – hỏi điều chưa từng nói ===");
  const ctx2 = await mem.getContextForPrompt("Mình thích màu gì nhất vậy?");
  const shouldUnknown = mem.shouldAdmitUnknown("Mình thích màu gì nhất vậy?", ctx2);
  console.log("hasRelevantMemory:", ctx2.hasRelevantMemory);
  console.log("shouldAdmitUnknown:", shouldUnknown);
  console.assert(shouldUnknown === true, "Phải thừa nhận không nhớ màu");
  console.log(shouldUnknown ? "✅ Chống bịa OK" : "❌ Chống bịa thất bại");

  console.log("\n=== TEST 5: Sửa / xóa fact có hiệu lực ngay ===");
  const first = mem.listFacts()[0];
  if (first) {
    await mem.editFact(first.id, { importance: 5, pinned: true });
    const after = mem.listFacts().find((f) => f.id === first.id);
    console.assert(after?.importance === 5 && after?.pinned === true, "Sửa phải có hiệu lực");
    console.log("Sửa OK:", after?.text, after?.importance, after?.pinned);

    mem.deleteFact(first.id);
    const stillThere = mem.listFacts().some((f) => f.id === first.id);
    console.assert(!stillThere, "Xóa phải có hiệu lực");
    console.log("Xóa OK");
  }

  console.log("\n=== STATS ===");
  console.log(mem.getStats());

  // Đóng DB trước khi xóa file
  mem.close();

  try {
    if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
  } catch (e) {
    console.warn("Không xóa được file db (không sao):", (e as Error).message);
  }

  console.log("\n✅ Tất cả test cơ bản đã chạy xong.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});