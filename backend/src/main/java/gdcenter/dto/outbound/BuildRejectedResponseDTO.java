package gdcenter.dto.outbound;

import gdcenter.structure.BuildRejectionCode;

public record BuildRejectedResponseDTO(
        String type,
        String code
) {
    public BuildRejectedResponseDTO(BuildRejectionCode code) {
        this("build_rejected", code.name());
    }
}
