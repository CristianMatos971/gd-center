CREATE TABLE physics_configs (
    id VARCHAR(64) PRIMARY KEY,
    tick_rate INTEGER NOT NULL CHECK (tick_rate > 0),
    gravity DOUBLE PRECISION NOT NULL CHECK (gravity > 0),
    walk_speed DOUBLE PRECISION NOT NULL CHECK (walk_speed > 0),
    run_speed DOUBLE PRECISION NOT NULL CHECK (run_speed > 0),
    jump_speed DOUBLE PRECISION NOT NULL CHECK (jump_speed > 0),
    player_width DOUBLE PRECISION NOT NULL CHECK (player_width > 0),
    player_height DOUBLE PRECISION NOT NULL CHECK (player_height > 0),
    player_depth DOUBLE PRECISION NOT NULL CHECK (player_depth > 0),
    player_eye_height DOUBLE PRECISION NOT NULL CHECK (player_eye_height > 0)
);

CREATE TABLE maps (
    id VARCHAR(64) PRIMARY KEY,
    version INTEGER NOT NULL,
    name VARCHAR(128) NOT NULL,
    sky_color VARCHAR(7) NOT NULL,
    ground_y DOUBLE PRECISION NOT NULL,
    ground_color VARCHAR(7) NOT NULL,
    min_x DOUBLE PRECISION NOT NULL,
    max_x DOUBLE PRECISION NOT NULL,
    min_z DOUBLE PRECISION NOT NULL,
    max_z DOUBLE PRECISION NOT NULL,
    build_grid DOUBLE PRECISION NOT NULL CHECK (build_grid > 0),
    build_min_size DOUBLE PRECISION NOT NULL CHECK (build_min_size > 0),
    build_max_size DOUBLE PRECISION NOT NULL CHECK (build_max_size >= build_min_size),
    build_max_structures INTEGER NOT NULL CHECK (build_max_structures > 0),
    build_max_y DOUBLE PRECISION NOT NULL CHECK (build_max_y > 0),
    physics_id VARCHAR(64) NOT NULL REFERENCES physics_configs (id),
    CHECK (min_x < max_x),
    CHECK (min_z < max_z)
);

CREATE TABLE map_spawn_points (
    id BIGSERIAL PRIMARY KEY,
    map_id VARCHAR(64) NOT NULL REFERENCES maps (id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL,
    x DOUBLE PRECISION NOT NULL,
    y DOUBLE PRECISION NOT NULL,
    z DOUBLE PRECISION NOT NULL,
    yaw DOUBLE PRECISION NOT NULL,
    UNIQUE (map_id, sort_order)
);

CREATE TABLE map_build_kinds (
    map_id VARCHAR(64) NOT NULL REFERENCES maps (id) ON DELETE CASCADE,
    kind VARCHAR(16) NOT NULL,
    width DOUBLE PRECISION NOT NULL CHECK (width > 0),
    height DOUBLE PRECISION NOT NULL CHECK (height > 0),
    depth DOUBLE PRECISION NOT NULL CHECK (depth > 0),
    color VARCHAR(7) NOT NULL,
    PRIMARY KEY (map_id, kind)
);

CREATE TABLE structures (
    id VARCHAR(36) PRIMARY KEY,
    map_id VARCHAR(64) NOT NULL REFERENCES maps (id) ON DELETE CASCADE,
    kind VARCHAR(16) NOT NULL CHECK (kind IN ('wall', 'floor', 'block')),
    x DOUBLE PRECISION NOT NULL,
    y DOUBLE PRECISION NOT NULL,
    z DOUBLE PRECISION NOT NULL,
    width DOUBLE PRECISION NOT NULL CHECK (width > 0),
    height DOUBLE PRECISION NOT NULL CHECK (height > 0),
    depth DOUBLE PRECISION NOT NULL CHECK (depth > 0),
    color VARCHAR(7) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_structures_map_id ON structures (map_id);
