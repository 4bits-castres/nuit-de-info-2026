CREATE TABLE "prelevements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ville" varchar(120) NOT NULL,
	"spot_id" uuid NOT NULL,
	"surfeur" varchar(120) NOT NULL,
	"date_prelevement" date NOT NULL,
	"heure_debut_baignade" time(0) NOT NULL,
	"heure_fin_baignade" time(0) NOT NULL,
	"duree_baignade" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prelevements_duree_positive" CHECK ("prelevements"."duree_baignade" > 0),
	CONSTRAINT "prelevements_heures_coherentes" CHECK ("prelevements"."heure_fin_baignade" > "prelevements"."heure_debut_baignade")
);
--> statement-breakpoint
CREATE TABLE "spots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lieu" varchar(200) NOT NULL,
	"nb_baigneurs" integer DEFAULT 0 NOT NULL,
	"nb_praticants_activites_nautiques" integer DEFAULT 0 NOT NULL,
	"nb_bateaux_peche" integer DEFAULT 0 NOT NULL,
	"nb_bateaux_loisir" integer DEFAULT 0 NOT NULL,
	"nb_bateaux_voile" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "spots_nb_baigneurs_positif" CHECK ("spots"."nb_baigneurs" >= 0),
	CONSTRAINT "spots_nb_praticants_nautiques_positif" CHECK ("spots"."nb_praticants_activites_nautiques" >= 0),
	CONSTRAINT "spots_nb_bateaux_peche_positif" CHECK ("spots"."nb_bateaux_peche" >= 0),
	CONSTRAINT "spots_nb_bateaux_loisir_positif" CHECK ("spots"."nb_bateaux_loisir" >= 0),
	CONSTRAINT "spots_nb_bateaux_voile_positif" CHECK ("spots"."nb_bateaux_voile" >= 0)
);
--> statement-breakpoint
ALTER TABLE "prelevements" ADD CONSTRAINT "prelevements_spot_id_spots_id_fk" FOREIGN KEY ("spot_id") REFERENCES "public"."spots"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "prelevements_spot_id_idx" ON "prelevements" USING btree ("spot_id");--> statement-breakpoint
CREATE INDEX "prelevements_date_idx" ON "prelevements" USING btree ("date_prelevement");--> statement-breakpoint
CREATE INDEX "prelevements_ville_idx" ON "prelevements" USING btree (lower("ville"));--> statement-breakpoint
CREATE INDEX "prelevements_surfeur_idx" ON "prelevements" USING btree (lower("surfeur"));--> statement-breakpoint
CREATE UNIQUE INDEX "spots_lieu_unique" ON "spots" USING btree (lower("lieu"));