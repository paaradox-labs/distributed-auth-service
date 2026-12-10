import type { Repository } from "typeorm";
import type { ITenant, TenantQueryParams } from "../types/index.js";
import type { Tenant } from "../entity/Tenant.js";

export class TenantService {
    constructor(private readonly tenantRepository: Repository<Tenant>) {}

    async create(tenantData: ITenant) {
        return await this.tenantRepository.save(tenantData);
    }

    async getAll(validatedQuery: TenantQueryParams) {
        const queryBuilder = this.tenantRepository.createQueryBuilder("tenant");

        if (validatedQuery.q) {
            const escaped = validatedQuery.q.replace(/[\\%_]/g, "\\$&");
            const searchTerm = `%${escaped}%`;

            queryBuilder.where(
                "CONCAT(tenant.name, ' ', tenant.address) ILike :q",
                { q: searchTerm },
            );
        }

        const result = await queryBuilder
            .skip((validatedQuery.currentPage - 1) * validatedQuery.perPage)
            .take(validatedQuery.perPage)
            .orderBy("tenant.id", "DESC")
            .getManyAndCount();

        return result;
    }

    async getById(tenantId: number) {
        return await this.tenantRepository.findOne({
            where: {
                id: tenantId,
            },
        });
    }

    async update(id: number, tenantData: ITenant) {
        return await this.tenantRepository.update(id, tenantData);
    }

    async deleteById(tenantId: number) {
        return await this.tenantRepository.delete(tenantId);
    }
}
