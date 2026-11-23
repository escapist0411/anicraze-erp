<?php
declare(strict_types=1);
namespace Anicraze\Locations;

use Anicraze\Http\ApiException;
use PDO;

final class StoreAvailability
{
    /** Mutations lock the store before inventory, serializing retirement/closure with new work. */
    public static function requireActive(PDO $db, string $id, bool $lock = false): array
    {
        $q = $db->prepare('SELECT id,code,name,status,location_type FROM stores WHERE id=?' . ($lock ? ' FOR UPDATE' : ''));
        $q->execute([$id]); $store = $q->fetch();
        if (!$store || $store['status'] !== 'ACTIVE') {
            throw new ApiException(409, 'STORE_UNAVAILABLE', 'This shop is inactive or closed. New operations are not allowed.');
        }
        return $store;
    }
}
