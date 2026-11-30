CREATE TABLE "reactions" (
	"video_id" text PRIMARY KEY NOT NULL,
	"raw_title" text NOT NULL,
	"artist" text,
	"title" text,
	"kind" text DEFAULT 'song' NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"thumbnail_url" text NOT NULL,
	"search_text" text DEFAULT '' NOT NULL,
	"artist_sort" text DEFAULT '' NOT NULL,
	"parse_ok" boolean DEFAULT false NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"locked" boolean DEFAULT false NOT NULL,
	"removed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "reactions_search_trgm" ON "reactions" USING gin ("search_text" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "reactions_artist_sort_idx" ON "reactions" USING btree ("artist_sort","published_at");--> statement-breakpoint
CREATE INDEX "reactions_published_idx" ON "reactions" USING btree ("published_at");