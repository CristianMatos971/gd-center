package gdcenter.map;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "physics_configs")
public class PhysicsConfigEntity {

    @Id
    @Column(name = "id", length = 64, nullable = false)
    private String id;

    @Column(name = "tick_rate", nullable = false)
    private int tickRate;

    @Column(name = "gravity", nullable = false)
    private double gravity;

    @Column(name = "walk_speed", nullable = false)
    private double walkSpeed;

    @Column(name = "run_speed", nullable = false)
    private double runSpeed;

    @Column(name = "jump_speed", nullable = false)
    private double jumpSpeed;

    @Column(name = "player_width", nullable = false)
    private double playerWidth;

    @Column(name = "player_height", nullable = false)
    private double playerHeight;

    @Column(name = "player_depth", nullable = false)
    private double playerDepth;

    @Column(name = "player_eye_height", nullable = false)
    private double playerEyeHeight;

    protected PhysicsConfigEntity() {
    }

    public MapData.Physics toDomain() {
        return new MapData.Physics(
                tickRate,
                gravity,
                walkSpeed,
                runSpeed,
                jumpSpeed,
                new MapData.PlayerDimensions(playerWidth, playerHeight, playerDepth, playerEyeHeight)
        );
    }
}
