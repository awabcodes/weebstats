CREATE TABLE `rivals` (
	`id` integer PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`read_at` integer NOT NULL,
	`payload` blob NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rivals_username_unique` ON `rivals` (`username`);