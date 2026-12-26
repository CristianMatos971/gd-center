package gdcenter.structure;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
public class StructurePersistenceService {

    private static final Logger log = LoggerFactory.getLogger(StructurePersistenceService.class);
    private static final long SAVE_INTERVAL_MS = 1000L;

    private final StructureStore store;
    private final Object deltaLock = new Object();
    private final Map<String, Structure> pendingUpserts = new LinkedHashMap<>();
    private final Set<String> pendingRemovals = new LinkedHashSet<>();
    private ScheduledExecutorService writerExecutor;

    public StructurePersistenceService(StructureStore store) {
        this.store = store;
    }

    public List<Structure> loadInitialStructures() {
        return store.loadAll();
    }

    @PostConstruct
    public void start() {
        this.writerExecutor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "gdcenter-structure-writer");
            t.setDaemon(true);
            return t;
        });
        this.writerExecutor.scheduleWithFixedDelay(
                this::flushPendingSafely,
                SAVE_INTERVAL_MS,
                SAVE_INTERVAL_MS,
                TimeUnit.MILLISECONDS
        );
    }

    public void recordChanges(List<Structure> added, List<Structure> updated, List<String> removedIds) {
        synchronized (deltaLock) {
            for (String id : removedIds) {
                pendingUpserts.remove(id);
                pendingRemovals.add(id);
            }
            for (Structure structure : added) {
                pendingRemovals.remove(structure.id());
                pendingUpserts.put(structure.id(), structure);
            }
            for (Structure structure : updated) {
                pendingRemovals.remove(structure.id());
                pendingUpserts.put(structure.id(), structure);
            }
        }
    }

    @PreDestroy
    public void stop() {
        if (writerExecutor != null) {
            writerExecutor.shutdown();
            try {
                writerExecutor.awaitTermination(2, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        flushPendingSafely();
    }

    public void flushPendingSafely() {
        List<Structure> upsertsToFlush;
        List<String> removalsToFlush;
        synchronized (deltaLock) {
            if (pendingUpserts.isEmpty() && pendingRemovals.isEmpty()) {
                return;
            }
            upsertsToFlush = new ArrayList<>(pendingUpserts.values());
            removalsToFlush = new ArrayList<>(pendingRemovals);
            pendingUpserts.clear();
            pendingRemovals.clear();
        }

        try {
            store.applyChanges(upsertsToFlush, removalsToFlush);
        } catch (Exception e) {
            synchronized (deltaLock) {
                for (String id : removalsToFlush) {
                    if (!pendingUpserts.containsKey(id)) {
                        pendingRemovals.add(id);
                    }
                }
                for (Structure structure : upsertsToFlush) {
                    if (!pendingRemovals.contains(structure.id())) {
                        pendingUpserts.putIfAbsent(structure.id(), structure);
                    }
                }
            }
            log.error("Failed to persist structure changes to PostgreSQL", e);
        }
    }
}
