package gdcenter.game;

import gdcenter.dto.inbound.PlayerInputDTO;
import gdcenter.dto.outbound.PlayerStateDTO;
import gdcenter.dto.outbound.PlayerSummaryDTO;
import gdcenter.dto.outbound.SnapshotPlayerDTO;
import gdcenter.movement.MovementSystem;
import org.springframework.web.socket.WebSocketSession;
import tools.jackson.databind.JsonNode;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

public class PlayerSessionState {

    public static final int MAX_INPUT_QUEUE_SIZE = 120;
    public static final int MAX_ACTION_QUEUE_SIZE = 64;
    private static final long ONE_SECOND_NANOS = 1_000_000_000L;

    public record QueuedAction(String type, JsonNode payload) {}

    private final String id;
    private final String name;
    private final WebSocketSession session;
    private final Deque<PlayerInputDTO> inputQueue = new ArrayDeque<>(MAX_INPUT_QUEUE_SIZE);
    private final Deque<QueuedAction> actionQueue = new ArrayDeque<>(MAX_ACTION_QUEUE_SIZE);
    private final Map<String, Deque<Long>> rateLimitBuckets = new HashMap<>();

    private double x;
    private double y;
    private double z;
    private double vy;
    private boolean onGround;
    private double yaw;
    private double pitch;
    private long lastProcessedSeq;

    public PlayerSessionState(
            String id,
            String name,
            WebSocketSession session,
            double x,
            double y,
            double z,
            double yaw
    ) {
        this.id = id;
        this.name = name;
        this.session = session;
        this.x = x;
        this.y = y;
        this.z = z;
        this.vy = 0.0;
        this.onGround = true;
        this.yaw = yaw;
        this.pitch = 0.0;
        this.lastProcessedSeq = 0L;
    }

    public void enqueueInput(PlayerInputDTO input) {
        if (inputQueue.size() >= MAX_INPUT_QUEUE_SIZE) {
            inputQueue.pollFirst();
        }
        inputQueue.addLast(input);
    }

    public PlayerInputDTO pollInput() {
        return inputQueue.pollFirst();
    }

    public void enqueueAction(String type, JsonNode payload) {
        if (actionQueue.size() >= MAX_ACTION_QUEUE_SIZE) {
            actionQueue.pollFirst();
        }
        actionQueue.addLast(new QueuedAction(type, payload));
    }

    public QueuedAction pollAction() {
        return actionQueue.pollFirst();
    }

    public boolean tryConsumeRateLimit(String bucket, int maxPerSecond, long nowNanos) {
        Deque<Long> timestamps = rateLimitBuckets.computeIfAbsent(
                bucket,
                ignored -> new ArrayDeque<>(maxPerSecond + 1)
        );
        long cutoff = nowNanos - ONE_SECOND_NANOS;
        while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
            timestamps.pollFirst();
        }
        if (timestamps.size() >= maxPerSecond) {
            return false;
        }
        timestamps.addLast(nowNanos);
        return true;
    }

    public void applyStep(MovementSystem.State nextState, double yaw, double pitch, long seq) {
        this.x = nextState.x();
        this.y = nextState.y();
        this.z = nextState.z();
        this.vy = nextState.vy();
        this.onGround = nextState.onGround();
        this.yaw = yaw;
        this.pitch = pitch;
        if (seq > this.lastProcessedSeq) {
            this.lastProcessedSeq = seq;
        }
    }

    public MovementSystem.State toMovementState() {
        return new MovementSystem.State(x, y, z, vy, onGround);
    }

    public PlayerStateDTO toStateDTO() {
        return new PlayerStateDTO(x, y, z, vy, onGround, yaw, pitch);
    }

    public PlayerSummaryDTO toSummaryDTO() {
        return new PlayerSummaryDTO(id, name, toStateDTO());
    }

    public SnapshotPlayerDTO toSnapshotDTO() {
        return new SnapshotPlayerDTO(id, x, y, z, vy, onGround, yaw, pitch, lastProcessedSeq);
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public WebSocketSession getSession() {
        return session;
    }

    public long getLastProcessedSeq() {
        return lastProcessedSeq;
    }
}
