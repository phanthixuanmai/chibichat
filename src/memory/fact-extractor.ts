/**
 * Trích fact từ memory_note (và speech).
 * Heuristic regex – nhẹ, không tốn LLM.
 */

export interface ExtractedFact {
  text: string;
  importance: number; // 1-5
}

export function extractFactsFromNote(memoryNote: string, speech = ""): ExtractedFact[] {
  const text = `${memoryNote} ${speech}`.trim();
  if (!text) return [];

  const facts: ExtractedFact[] = [];
  const lower = text.toLowerCase();

  // --- Tên ---
  // Bắt nhiều dạng: "tên tôi là", "mình tên là", "Người dùng tên X", "tên: X"
  const namePatterns = [
    /(?:tên (?:tôi|mình|em) là|mình tên là|tôi tên là|mình là|tôi là)\s+([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ\s]{1,25})/i,
    /(?:người dùng|user)\s+tên\s+([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ\s]{1,25})/i,
    /tên\s*[:\-]?\s*([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ\s]{1,20})(?:[,\.]|$)/i,
  ];
  for (const pat of namePatterns) {
    const m = text.match(pat);
    if (m) {
      const name = m[1].trim().replace(/\s+/g, " ");
      if (name.length >= 2 && !/^(là|của|và|thích|không)$/i.test(name)) {
        facts.push({ text: `Tên người dùng: ${name}`, importance: 5 });
        break;
      }
    }
  }

  // --- Không thích (ưu tiên trước) ---
  const dislikeMatches = lower.matchAll(/(?:không thích|ghét|chán)\s+([^.!?,]{3,40})/g);
  for (const m of dislikeMatches) {
    facts.push({ text: `Không thích: ${m[1].trim()}`, importance: 3 });
  }

  // --- Sở thích ---
  const likeMatches = lower.matchAll(/(?<!không )(?:thích|yêu|mê|thích nhất)\s+([^.!?,]{3,40})/g);
  for (const m of likeMatches) {
    facts.push({ text: `Sở thích: ${m[1].trim()}`, importance: 4 });
  }

  // --- Tuổi ---
  const ageMatch = lower.match(/(?:tôi|mình|người dùng)?\s*(\d{1,2})\s*tuổi/);
  if (ageMatch) {
    facts.push({ text: `Tuổi: ${ageMatch[1]}`, importance: 4 });
  }

  // --- Nghề / học ---
  const jobMatch = lower.match(
    /(?:làm|là|học)\s+(sinh viên|kỹ sư|bác sĩ|giáo viên|lập trình viên|developer|nhân viên|học sinh)[^.!?]{0,25}/
  );
  if (jobMatch) {
    facts.push({ text: `Nghề nghiệp / học vấn: ${jobMatch[0].trim()}`, importance: 4 });
  }

  // --- Địa điểm ---
  const locMatch = text.match(/(?:sống ở|ở|từ)\s+([A-Za-zÀ-ỹ\s]{2,25})/i);
  if (locMatch) {
    facts.push({ text: `Địa điểm: ${locMatch[1].trim()}`, importance: 3 });
  }

  // Fallback
  if (facts.length === 0 && memoryNote.trim().length > 8) {
    facts.push({ text: memoryNote.trim().slice(0, 120), importance: 3 });
  }

  return facts;
}