import Link from "next/link";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-neutral-200 rounded-xl p-5 bg-white">
      <h3 className="font-semibold text-sm mb-2 text-neutral-900">{title}</h3>
      <div className="text-sm text-neutral-600 leading-relaxed space-y-2">{children}</div>
    </div>
  );
}

function FlowBox({ label, sub }: { label: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-center shrink-0">
      <div className="text-xs font-semibold text-neutral-800">{label}</div>
      {sub && <div className="text-[10px] text-neutral-400 mt-0.5">{sub}</div>}
    </div>
  );
}

function Arrow() {
  return <div className="text-neutral-300 text-lg shrink-0">→</div>;
}

export default function TheoryPage() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-10">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">How Retrieval-Augmented Generation works</h1>
          <p className="mt-2 text-sm text-neutral-600 max-w-2xl">
            RAG is a way to make a language model answer using facts it was never trained on —
            your own documents — without retraining the model itself. This page walks through
            the theory; the <Link href="/" className="underline font-medium">Practice</Link> tab
            runs the exact pipeline described here, live, against your local Ollama models.
          </p>
        </div>

        <section>
          <h2 className="text-lg font-semibold mb-3">Why RAG exists</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <Card title="Knowledge cutoff">
              <p>A model only knows what was in its training data. It has never seen your PDF,
              your notes, or anything written after training ended.</p>
            </Card>
            <Card title="Hallucination">
              <p>Asked about something it doesn&apos;t know, a model will often generate a
              plausible-sounding but wrong answer instead of saying &quot;I don&apos;t know.&quot;</p>
            </Card>
            <Card title="Fine-tuning is expensive">
              <p>Baking new knowledge into model weights requires training runs and doesn&apos;t
              update easily. RAG updates instantly — just re-index the document.</p>
            </Card>
          </div>
          <p className="mt-3 text-sm text-neutral-600">
            RAG sidesteps all three: instead of relying on what&apos;s stored in the model&apos;s
            weights, it fetches relevant text from an external source <em>at query time</em> and
            hands it to the model as part of the prompt. The model still generates the answer —
            it just gets to read the source material first, like an open-book exam.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">Two pipelines: ingestion and query</h2>

          <p className="text-sm text-neutral-600 mb-3">
            <strong>1. Ingestion</strong> (runs once per document, when you upload it):
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <FlowBox label="Document" sub=".txt / .md / .pdf" />
            <Arrow />
            <FlowBox label="Chunking" sub="split into ~800 char pieces" />
            <Arrow />
            <FlowBox label="Embedding" sub="nomic-embed-text" />
            <Arrow />
            <FlowBox label="Vector store" sub="chunk text + vector, on disk" />
          </div>

          <p className="text-sm text-neutral-600 mt-6 mb-3">
            <strong>2. Query</strong> (runs every time you ask a question):
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <FlowBox label="Your question" />
            <Arrow />
            <FlowBox label="Embedding" sub="same embed model" />
            <Arrow />
            <FlowBox label="Similarity search" sub="cosine similarity" />
            <Arrow />
            <FlowBox label="Top-K chunks" sub="most relevant text" />
            <Arrow />
            <FlowBox label="Augmented prompt" sub="question + chunks" />
            <Arrow />
            <FlowBox label="LLM" sub="phi3.5" />
            <Arrow />
            <FlowBox label="Answer" />
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">The four ideas that make it work</h2>
          <div className="space-y-4">
            <Card title="1. Chunking">
              <p>
                Documents are split into smaller pieces (this app uses ~800 characters with 150
                characters of overlap) before embedding. Chunks are small enough that each one
                stays topically focused, and overlap keeps a sentence that spans a boundary
                readable in both neighboring chunks.
              </p>
              <p>
                <strong>Trade-off:</strong> tiny chunks retrieve precisely but lose surrounding
                context; huge chunks keep context but dilute the embedding&apos;s focus and waste
                space in the model&apos;s context window.
              </p>
            </Card>

            <Card title="2. Embeddings — turning text into vectors">
              <p>
                An embedding model maps a piece of text to a vector of numbers (nomic-embed-text
                uses 768 dimensions) such that texts with similar <em>meaning</em> land near each
                other in that vector space — even if they don&apos;t share any words. &quot;The
                cat sat on the mat&quot; and &quot;a feline rested on the rug&quot; end up close
                together.
              </p>
              <p>Every chunk gets embedded once at upload time and the vector is stored alongside it.</p>
            </Card>

            <Card title="3. Similarity search">
              <p>
                When you ask a question, it gets embedded with the <em>same</em> model. Then every
                stored chunk vector is compared to the question vector using cosine similarity:
              </p>
              <pre className="bg-neutral-50 border border-neutral-200 rounded-md p-2 text-xs overflow-x-auto">
                {"similarity(A, B) = (A · B) / (‖A‖ × ‖B‖)"}
              </pre>
              <p>
                This measures the angle between the two vectors, ranging from -1 to 1 — it cares
                about direction (meaning), not magnitude (length of text). The chunks with the
                highest score are the &quot;Top-K&quot; retrieved chunks.
              </p>
            </Card>

            <Card title="4. Prompt augmentation">
              <p>
                The retrieved chunks are inserted into the system prompt alongside instructions
                telling the model to answer only from that context and to cite which source it
                used. The model then generates a normal completion — it has no special
                &quot;RAG mode,&quot; it&apos;s just reading extra context you handed it.
              </p>
            </Card>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">Where it breaks</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <Card title="Bad retrieval → bad answer">
              <p>If the relevant chunk never makes it into the Top-K (wrong chunk size, ambiguous
              phrasing, embedding model not suited to the domain), the model has nothing to work
              with and either says it doesn&apos;t know or hallucinates anyway.</p>
            </Card>
            <Card title="Lost in the middle">
              <p>Models tend to pay less attention to information buried in the middle of a long
              prompt. Stuffing in too many chunks can hurt more than help.</p>
            </Card>
            <Card title="Stale index">
              <p>If the source document changes, the vector store doesn&apos;t know until you
              re-upload and re-embed it — retrieval is only as fresh as the last ingestion.</p>
            </Card>
            <Card title="Still not grounded generation">
              <p>RAG makes hallucination less likely, not impossible. The model can still
              misread or misquote the retrieved context.</p>
            </Card>
          </div>
        </section>

        <div className="border border-neutral-200 rounded-xl p-5 bg-neutral-900 text-white flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-semibold text-sm">See it happen step by step</p>
            <p className="text-xs text-neutral-300 mt-1">
              Upload a document and ask a question — the Practice tab shows each pipeline stage
              live, plus exactly which chunks were retrieved and their similarity scores.
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 bg-white text-neutral-900 text-sm font-medium rounded-full px-4 py-2"
          >
            Go to Practice →
          </Link>
        </div>
      </div>
    </div>
  );
}
