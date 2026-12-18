"use client";

import { ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { ARTICLES, TOPICS } from "@/lib/dashboard/help";
import { EmptyState, Pane } from "./ui";

export function HelpView() {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = ARTICLES.filter((article) => {
    const text = `${article.question} ${article.answer.join(" ")}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <div className="grid gap-4">
      <section aria-label="Search" className="app-dark app-land grid gap-4 p-6 sm:p-8">
        <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] sm:text-[28px]">What do you need help with?</h2>
        <label className="relative max-w-[560px]">
          <span className="sr-only">Search the answers</span>
          <Search size={17} aria-hidden="true" className="app-quiet absolute top-1/2 left-4 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try: waiting, prompt, limit"
            className="app-input h-12 rounded-full pl-11"
          />
        </label>
      </section>

      {found.length === 0 ? (
        <Pane>
          <EmptyState title="No answer with those words">Try one shorter word.</EmptyState>
        </Pane>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {TOPICS.map((topic, i) => {
            const articles = found.filter((article) => article.topic === topic.id);
            if (articles.length === 0) return null;
            return (
              <Pane key={topic.id} i={i + 1} title={topic.label} className="pb-2">
                <ul>
                  {articles.map((article) => (
                    <li key={article.id} className="border-t border-[var(--line)]">
                      <details className="group" open={words.length > 0 && found.length <= 3 ? true : undefined}>
                        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                          {article.question}
                          <ChevronDown size={17} aria-hidden="true" className="flex-none transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="app-quiet grid max-w-[60ch] gap-2 pb-4 text-[14.5px]">
                          {article.answer.map((line) => (
                            <p key={line}>{line}</p>
                          ))}
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </Pane>
            );
          })}
        </div>
      )}
    </div>
  );
}
