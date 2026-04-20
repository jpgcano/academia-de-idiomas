import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

// CONFIG
if (!process.env.OPENAI_API_KEY) {
  console.error("Error: OPENAI_API_KEY environment variable is not set.");
  process.exit(1);
}
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  console.error("Error: SUPABASE_URL and SUPABASE_KEY environment variables are not set.");
  process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// 1. Leer documentos
const folder = "./data";
if (!fs.existsSync(folder)) {
  console.error(`Error: Folder '${folder}' does not exist. Please create it and add your documents.`);
  process.exit(1);
}
const files = fs.readdirSync(folder);

function chunkText(text, chunkSize = 500, overlap = 80) {
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    const end = start + chunkSize;
    chunks.push(text.slice(start, end));
    start += chunkSize - overlap;
  }

  return chunks;
}

async function main() {
  for (const file of files) {
    const content = fs.readFileSync(
      path.join(folder, file),
      "utf-8"
    );

    const chunks = chunkText(content);

    for (const chunk of chunks) {
      // 2. Crear embedding
      const emb = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: chunk
      });

      const embedding = emb.data[0].embedding;

      // 3. Guardar en Supabase
      await supabase.from("documentos").insert({
        contenido: chunk,
        embedding,
        metadata: {
          archivo: file
        }
      });
    }
  }

  console.log("Indexación completa");
}

main();
