import { NextRequest, NextResponse } from "next/server";
import { getLexiconBySlug, lexiconS3Prefix } from "@/lib/db";
import { listFavorites } from "@/lib/content";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=300, s-maxage=300",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ lexicon: string }> }
) {
  const { lexicon: slug } = await params;
  const lexicon = await getLexiconBySlug(slug);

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
      href: `https://pensieve.click/${lexicon.slug}/${note.slug.join("/")}`,
    })),
  };

  return NextResponse.json(response, { headers: CORS_HEADERS });
}
