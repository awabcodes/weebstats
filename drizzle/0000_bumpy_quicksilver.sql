CREATE TABLE `anime` (
	`id` integer PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`title_english` text,
	`picture` text,
	`format` text NOT NULL,
	`source` text,
	`episodes` integer NOT NULL,
	`episode_seconds` integer NOT NULL,
	`season` text,
	`release_year` integer,
	`mal_score` real,
	`adult` integer NOT NULL,
	`genres` text NOT NULL,
	`studios` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `entries` (
	`profile_id` integer NOT NULL,
	`anime_id` integer NOT NULL,
	`status` text NOT NULL,
	`score` integer NOT NULL,
	`progress` integer NOT NULL,
	`rewatching` integer NOT NULL,
	`rewatches` integer NOT NULL,
	`start_date` text,
	`finish_date` text,
	`tags` text NOT NULL,
	`comments` text NOT NULL,
	`updated_at` text,
	PRIMARY KEY(`profile_id`, `anime_id`),
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`anime_id`) REFERENCES `anime`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` integer PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_username_unique` ON `profiles` (`username`);--> statement-breakpoint
CREATE TABLE `reads` (
	`id` integer PRIMARY KEY NOT NULL,
	`profile_id` integer NOT NULL,
	`at` integer NOT NULL,
	`reason` text NOT NULL,
	`ok` integer NOT NULL,
	`added` integer DEFAULT 0 NOT NULL,
	`updated` integer DEFAULT 0 NOT NULL,
	`removed` integer DEFAULT 0 NOT NULL,
	`error` text,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `reads_profile` ON `reads` (`profile_id`,`at`);--> statement-breakpoint
CREATE TABLE `snapshots` (
	`id` integer PRIMARY KEY NOT NULL,
	`profile_id` integer NOT NULL,
	`taken_at` integer NOT NULL,
	`reason` text NOT NULL,
	`hash` text NOT NULL,
	`entry_count` integer NOT NULL,
	`payload` blob NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `snapshots_profile` ON `snapshots` (`profile_id`,`taken_at`);