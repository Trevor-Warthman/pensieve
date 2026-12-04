import { NextRequest, NextResponse } from "next/server";
import { getLexiconBySlug, lexiconS3Prefix } from "@/lib/db";
import { listFavorites } from "@/lib/content";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ lexicon: string }> }
) {
  const { lexicon: slug } = await params;
  // This public embed is intentionally enabled only for the Recipes collection.
  const lexicon = slug === "recipes" ? await getLexiconBySlug(slug) : null;

  if (!lexicon) {
    return NextResponse.json(
      { error: "Lexicon not found" },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  // Password-protected lexicons are not accessible via public API
  if (lexicon.passwordHash) {
    return NextResponse.json(
      { error: "This lexicon requires authentication" },
      { status: 403, headers: CORS_HEADERS }
    );
  }

  const favorites = await listFavorites(lexiconS3Prefix(lexicon), lexicon.publishDefault);

  // Return only public-safe fields for embedding
  const response = {
    lexicon: {
      slug: lexicon.slug,
      title: lexicon.title,
    },
    favorites: favorites.map((note) => ({
      slug: note.slug.join("/"),
      title: note.title,
      tags: note.tags,
      href: `https://pensieve.click/recipes/${note.slug.map(encodeURIComponent).join("/")}`,
    })),
  };

  return NextResponse.json(response, { headers: CORS_HEADERS });
}
