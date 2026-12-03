import { describe, expect, it, vi } from "vitest";
import {
  getGiftPacketByPacketId,
  getGiftPacketByShareCode,
  listGiftPackets,
  upsertGiftPacket,
} from "./packetRepository";

const record = {
  packetId: `0x${"11".repeat(32)}`,
  creatorAddress: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
  chainId: 1439,
  contractAddress: "0x1234567890123456789012345678901234567890",
  createTxHash: `0x${"22".repeat(32)}`,
  createdBlockNumber: "123",
  createdBlockTimestamp: "2026-07-19T00:00:00.000Z",
};

describe("gift packet repository", () => {
  it("upserts the normalized chain identity", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [record] });

    await upsertGiftPacket({ query }, record, () => "3kP9xQ7m");

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO public."gift-packets"'),
      expect.arrayContaining([record.packetId, record.creatorAddress, "3kP9xQ7m"]),
    );
  });

  it("lists one normalized creator newest first", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });

    await listGiftPackets({ query }, record.creatorAddress.toUpperCase());

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("ORDER BY created_block_timestamp DESC"),
      [record.creatorAddress],
    );
  });

  it("resolves one case-sensitive share code", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });

    await getGiftPacketByShareCode({ query }, "3kP9xQ7m");

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE share_code = $1"),
      ["3kP9xQ7m"],
    );
  });

  it("names the public schema in every query, whatever search_path the pooled connection carries", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [record] });

    await upsertGiftPacket({ query }, record, () => "3kP9xQ7m");
    await listGiftPackets({ query }, record.creatorAddress);
    await getGiftPacketByShareCode({ query }, "3kP9xQ7m");
    await getGiftPacketByPacketId({ query }, record.packetId);

    expect(query).toHaveBeenCalledTimes(4);
    for (const [sql] of query.mock.calls) {
      expect(sql).toContain('public."gift-packets"');
      expect(sql).not.toMatch(/(FROM|INTO)\s+"gift-packets"/);
    }
  });
});
